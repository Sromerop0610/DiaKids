import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { connectDatabase } from "../../src/config/database.js";
import {
  hashLinkCode,
  normalizeLinkCode,
} from "../../src/services/linkService.js";

const TEST_URI = process.env.MONGODB_URI_TEST;
const JWT_SECRET = "integration-test-secret";
const LINK_CODE_SECRET = "integration-link-code-secret-1234567890";
const integrationDescribe = TEST_URI ? describe : describe.skip;

let database;
let app;
let counter = 0;

function unique(prefix) {
  counter += 1;
  return `${prefix}${Date.now()}${counter}`;
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createUser(role) {
  const username = unique(role === "tutor" ? "tutor" : "nino");
  const password = "secret1";
  const body = {
    role,
    username,
    password,
    displayName: username,
  };

  if (role === "tutor") {
    body.email = `${username}@example.test`;
  }

  const registered = await request(app)
    .post("/api/auth/register")
    .send(body);

  expect(registered.status).toBe(201);

  const loggedIn = await request(app)
    .post("/api/auth/login")
    .send({ username, password });

  expect(loggedIn.status).toBe(200);

  return {
    username,
    password,
    token: loggedIn.body.token,
    user: loggedIn.body.user,
  };
}

async function createProfile(tutorToken, nickname = "Lucía") {
  const response = await request(app)
    .post("/api/profiles/children")
    .set(auth(tutorToken))
    .send({ nickname });

  expect(response.status).toBe(201);

  return response.body;
}

async function redeem(childToken, code) {
  return request(app)
    .post("/api/profiles/link")
    .set(auth(childToken))
    .send({ code });
}

integrationDescribe("flujo de perfiles con MongoDB real", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = JWT_SECRET;
    process.env.LINK_CODE_SECRET = LINK_CODE_SECRET;

    const base = new URL(TEST_URI);
    const baseName = base.pathname.slice(1) || "diakids";
    base.pathname = `/${baseName}_${Date.now()}_${Math.random()
      .toString(16)
      .slice(2)}`;

    database = await connectDatabase(base.toString());
    app = createApp(database);
  }, 20000);

  afterAll(async () => {
    if (database) {
      await database.db.dropDatabase();
      await database.close();
    }
  });

  it("completa el recorrido tutor-niño/a y aísla a los demás usuarios", async () => {
    const tutor = await createUser("tutor");
    const child = await createUser("nino");
    const otherTutor = await createUser("tutor");
    const otherChild = await createUser("nino");

    const created = await createProfile(tutor.token);
    const profileId = created.profile.id;

    expect(created.profile).toMatchObject({
      nickname: "Lucía",
      linked: false,
    });
    expect(created.profile).not.toHaveProperty("userId");
    expect(created.profile).not.toHaveProperty("createdBy");
    expect(created.invitation).not.toHaveProperty("tokenHash");
    expect(normalizeLinkCode(created.invitation.code)).toBe(
      created.invitation.code,
    );

    const beforeLink = await request(app)
      .get("/api/profiles/me")
      .set(auth(child.token));
    expect(beforeLink.status).toBe(404);

    const linked = await redeem(child.token, created.invitation.code);
    expect(linked.status).toBe(200);
    expect(linked.body.profile).toMatchObject({
      id: profileId,
      nickname: "Lucía",
      linked: true,
    });

    const mine = await request(app)
      .get("/api/profiles/me")
      .set(auth(child.token));
    expect(mine.status).toBe(200);
    expect(mine.body.profile.id).toBe(profileId);

    const list = await request(app)
      .get("/api/profiles/children")
      .set(auth(tutor.token));
    expect(list.status).toBe(200);
    expect(list.body.profiles.map((profile) => profile.id)).toEqual([
      profileId,
    ]);

    const detail = await request(app)
      .get(`/api/profiles/children/${profileId}`)
      .set(auth(tutor.token));
    expect(detail.status).toBe(200);
    expect(detail.body.profile.id).toBe(profileId);

    const otherTutorList = await request(app)
      .get("/api/profiles/children")
      .set(auth(otherTutor.token));
    expect(otherTutorList.status).toBe(200);
    expect(otherTutorList.body.profiles).toEqual([]);

    const otherTutorDetail = await request(app)
      .get(`/api/profiles/children/${profileId}`)
      .set(auth(otherTutor.token));
    expect(otherTutorDetail.status).toBe(404);

    const otherChildDetail = await request(app)
      .get(`/api/profiles/children/${profileId}`)
      .set(auth(otherChild.token));
    expect(otherChildDetail.status).toBe(404);

    const reused = await redeem(otherChild.token, created.invitation.code);
    expect(reused.status).toBe(400);
    expect(reused.body.code).toBe("INVALID_LINK_CODE");
  }, 20000);

  it("rechaza peticiones sin token, con token caducado o con rol incorrecto", async () => {
    const tutor = await createUser("tutor");
    const child = await createUser("nino");

    const withoutToken = await request(app)
      .post("/api/profiles/children")
      .send({ nickname: "Lucía" });
    expect(withoutToken.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: tutor.user.id, role: "tutor", username: tutor.username },
      JWT_SECRET,
      { expiresIn: "-1s" },
    );
    const expired = await request(app)
      .get("/api/profiles/children")
      .set(auth(expiredToken));
    expect(expired.status).toBe(401);

    const childCreates = await request(app)
      .post("/api/profiles/children")
      .set(auth(child.token))
      .send({ nickname: "Lucía" });
    expect(childCreates.status).toBe(403);

    const tutorLinks = await request(app)
      .post("/api/profiles/link")
      .set(auth(tutor.token))
      .send({ code: "ABCD2345" });
    expect(tutorLinks.status).toBe(403);
  }, 20000);

  it("rechaza una invitación caducada sin vincular el perfil", async () => {
    const tutor = await createUser("tutor");
    const child = await createUser("nino");
    const created = await createProfile(tutor.token);
    const invitation = await database.db
      .collection("linkInvitations")
      .findOne({ childProfileId: new ObjectId(created.profile.id) });

    expect(invitation).toBeTruthy();

    await database.db.collection("linkInvitations").updateOne(
      { _id: invitation._id },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );

    const response = await redeem(child.token, created.invitation.code);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("INVALID_LINK_CODE");

    const profile = await database.db
      .collection("childProfiles")
      .findOne({ _id: new ObjectId(created.profile.id) });
    expect(profile.userId).toBeUndefined();
  }, 20000);

  it("permite que solo un niño/a canjee el mismo código a la vez", async () => {
    const tutor = await createUser("tutor");
    const childA = await createUser("nino");
    const childB = await createUser("nino");
    const created = await createProfile(tutor.token);

    const [first, second] = await Promise.all([
      redeem(childA.token, created.invitation.code),
      redeem(childB.token, created.invitation.code),
    ]);

    expect([first.status, second.status].sort()).toEqual([200, 400]);

    const winner = first.status === 200 ? childA : childB;
    const loser = first.status === 200 ? childB : childA;

    const winnerProfile = await request(app)
      .get("/api/profiles/me")
      .set(auth(winner.token));
    expect(winnerProfile.status).toBe(200);

    const loserProfile = await request(app)
      .get("/api/profiles/me")
      .set(auth(loser.token));
    expect(loserProfile.status).toBe(404);
  }, 20000);

  it("rechaza un segundo perfil para la misma cuenta infantil sin consumir la invitación", async () => {
    const tutor = await createUser("tutor");
    const child = await createUser("nino");
    const first = await createProfile(tutor.token, "Lucía");
    const linked = await redeem(child.token, first.invitation.code);
    expect(linked.status).toBe(200);

    const second = await createProfile(tutor.token, "Mateo");
    const response = await redeem(child.token, second.invitation.code);

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("CHILD_ALREADY_HAS_PROFILE");

    const invitation = await database.db
      .collection("linkInvitations")
      .findOne({
        childProfileId: new ObjectId(second.profile.id),
        tokenHash: hashLinkCode(second.invitation.code),
      });

    expect(invitation.usedAt).toBeNull();
    expect(invitation.usedBy).toBeNull();
  }, 20000);

  it("guarda lecturas de glucosa del menor y del tutor y rechaza al resto", async () => {
    const tutor = await createUser("tutor");
    const child = await createUser("nino");
    const otherTutor = await createUser("tutor");
    const otherChild = await createUser("nino");
    const created = await createProfile(tutor.token);
    const profileId = created.profile.id;

    const linked = await redeem(child.token, created.invitation.code);
    expect(linked.status).toBe(200);

    const measuredAt = "2026-12-14T09:45:00.000Z";
    const childBody = {
      value: 120,
      unit: "mg/dL",
      measuredAt,
    };
    const tutorBody = { ...childBody, childProfileId: profileId };

    const childResponse = await request(app)
      .post("/api/glucose")
      .set(auth(child.token))
      .send(childBody);

    expect(childResponse.status).toBe(201);
    expect(childResponse.body.record).toMatchObject({
      childProfileId: profileId,
      createdBy: child.user.id,
      value: 120,
      unit: "mg/dL",
      measuredAt,
    });

    // El menor no puede elegir otro perfil: el servidor usa el de su cuenta.
    const foreignProfileResponse = await request(app)
      .post("/api/glucose")
      .set(auth(child.token))
      .send({ ...childBody, childProfileId: new ObjectId().toString() });

    expect(foreignProfileResponse.status).toBe(201);
    expect(foreignProfileResponse.body.record.childProfileId).toBe(profileId);

    const tutorResponse = await request(app)
      .post("/api/glucose")
      .set(auth(tutor.token))
      .send({ ...tutorBody, value: 6.7, unit: "mmol/L" });

    expect(tutorResponse.status).toBe(201);
    expect(tutorResponse.body.record.childProfileId).toBe(profileId);
    expect(tutorResponse.body.record.createdBy).toBe(tutor.user.id);

    const childStored = await database.db
      .collection("glucoseRecords")
      .findOne({ _id: new ObjectId(childResponse.body.record.id) });

    expect(childStored).toMatchObject({
      childProfileId: new ObjectId(profileId),
      createdBy: new ObjectId(child.user.id),
      value: 120,
      unit: "mg/dL",
    });
    expect(childStored.measuredAt.toISOString()).toBe(measuredAt);

    const beforeRejected = await database.db
      .collection("glucoseRecords")
      .countDocuments({ childProfileId: new ObjectId(profileId) });

    const otherTutorResponse = await request(app)
      .post("/api/glucose")
      .set(auth(otherTutor.token))
      .send(tutorBody);
    expect(otherTutorResponse.status).toBe(404);
    expect(otherTutorResponse.body.code).toBe("PROFILE_NOT_FOUND");

    const otherChildResponse = await request(app)
      .post("/api/glucose")
      .set(auth(otherChild.token))
      .send({ ...childBody, childProfileId: profileId });
    expect(otherChildResponse.status).toBe(404);
    expect(otherChildResponse.body.code).toBe("PROFILE_NOT_FOUND");

    const tutorWithoutProfileResponse = await request(app)
      .post("/api/glucose")
      .set(auth(tutor.token))
      .send(childBody);
    expect(tutorWithoutProfileResponse.status).toBe(400);
    expect(tutorWithoutProfileResponse.body.code).toBe("INVALID_GLUCOSE_RECORD");

    const invalidResponse = await request(app)
      .post("/api/glucose")
      .set(auth(child.token))
      .send({ ...childBody, value: true });
    expect(invalidResponse.status).toBe(400);
    expect(invalidResponse.body.code).toBe("INVALID_GLUCOSE_RECORD");

    const afterRejected = await database.db
      .collection("glucoseRecords")
      .countDocuments({ childProfileId: new ObjectId(profileId) });

    expect(afterRejected).toBe(beforeRejected);
  }, 20000);

  it("crea los índices únicos, parciales y TTL necesarios", async () => {
    const childIndexes = await database.db
      .collection("childProfiles")
      .listIndexes()
      .toArray();
    const childUserIndex = childIndexes.find(
      (index) => index.name === "uniq_child_profile_user",
    );

    expect(childUserIndex).toMatchObject({ unique: true });
    expect(childUserIndex.partialFilterExpression).toEqual({
      userId: { $type: "objectId" },
    });

    const invitationIndexes = await database.db
      .collection("linkInvitations")
      .listIndexes()
      .toArray();

    expect(
      invitationIndexes.find(
        (index) => index.name === "uniq_link_invitation_token",
      ),
    ).toMatchObject({ unique: true });
    expect(
      invitationIndexes.find(
        (index) => index.name === "link_invitation_ttl",
      ),
    ).toMatchObject({ expireAfterSeconds: 0 });

    const linkIndexes = await database.db
      .collection("guardianChildLinks")
      .listIndexes()
      .toArray();

    expect(
      linkIndexes.find(
        (index) => index.name === "uniq_guardian_child_link",
      ),
    ).toMatchObject({ unique: true });

    const glucoseIndexes = await database.db
      .collection("glucoseRecords")
      .listIndexes()
      .toArray();

    expect(
      glucoseIndexes.find(
        (index) => index.name === "glucose_records_by_profile_measured_at",
      ),
    ).toMatchObject({
      key: { childProfileId: 1, measuredAt: -1 },
    });
  }, 20000);
});
