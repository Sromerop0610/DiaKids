import { ObjectId } from "mongodb";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { connectDatabase } from "../../src/config/database.js";
import { getModelCollections } from "../../src/models/index.js";

const TEST_URI = process.env.MONGODB_URI_TEST;
const JWT_SECRET = "integration-test-secret";
const LINK_CODE_SECRET = "integration-link-code-secret-1234567890";
const integrationDescribe = TEST_URI ? describe : describe.skip;

const MEASURED_AT = "2026-12-14T09:45:00.000Z";

let database;
let databaseUri;
let app;
let collections;
let connected = false;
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

  const registered = await request(app).post("/api/auth/register").send(body);

  expect(registered.status).toBe(201);

  const loggedIn = await request(app)
    .post("/api/auth/login")
    .send({ username, password });

  expect(loggedIn.status).toBe(200);

  return {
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
  return request(app).post("/api/profiles/link").set(auth(childToken)).send({
    code,
  });
}

async function createLinkedChild({ nickname = "Lucía" } = {}) {
  const tutor = await createUser("tutor");
  const child = await createUser("nino");
  const created = await createProfile(tutor.token, nickname);
  const linked = await redeem(child.token, created.invitation.code);

  expect(linked.status).toBe(200);

  return {
    tutor,
    child,
    profileId: created.profile.id,
  };
}

function validBody(overrides = {}) {
  return {
    value: 120,
    unit: "mg/dL",
    measuredAt: MEASURED_AT,
    ...overrides,
  };
}

function postGlucose(token, body) {
  const call = request(app).post("/api/glucose");

  if (token) {
    call.set(auth(token));
  }

  return call.send(body);
}

function getGlucose(token, childProfileId) {
  const call = request(app).get("/api/glucose");

  if (token) {
    call.set(auth(token));
  }

  if (childProfileId !== undefined) {
    call.query({ childProfileId });
  }

  return call;
}

async function countReadings(profileId) {
  return collections.glucoseRecords.countDocuments({
    childProfileId: new ObjectId(profileId),
  });
}

integrationDescribe("lecturas de glucosa por HTTP con MongoDB real", () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = JWT_SECRET;
    process.env.LINK_CODE_SECRET = LINK_CODE_SECRET;

    const base = new URL(TEST_URI);
    const baseName = base.pathname.slice(1) || "diakids";

    base.pathname = `/${baseName}_${Date.now()}_${Math.random()
      .toString(16)
      .slice(2)}`;

    databaseUri = base.toString();
    database = await connectDatabase(databaseUri);
    connected = true;
    collections = getModelCollections(database);
    app = createApp(database);
  }, 20000);

  afterAll(async () => {
    if (!database) {
      return;
    }

    if (!connected) {
      database = await connectDatabase(databaseUri);
      connected = true;
    }

    await database.db.dropDatabase();
    await database.close();
  }, 20000);

  it("registra una lectura del menor en su propio perfil y devuelve la lectura creada", async () => {
    const { child, profileId } = await createLinkedChild();
    const before = await countReadings(profileId);

    const response = await postGlucose(child.token, validBody());

    expect(response.status).toBe(201);
    expect(response.body.status).toBe("ok");
    expect(response.body.record).toMatchObject({
      childProfileId: profileId,
      createdBy: child.user.id,
      value: 120,
      unit: "mg/dL",
      measuredAt: MEASURED_AT,
    });
    expect(response.body.record.id).toMatch(/^[a-f\d]{24}$/);
    expect(response.body.record.createdAt).toEqual(expect.any(String));
    expect(response.body.record).not.toHaveProperty("_id");

    const stored = await collections.glucoseRecords.findOne({
      _id: new ObjectId(response.body.record.id),
    });

    expect(stored).toMatchObject({
      childProfileId: new ObjectId(profileId),
      createdBy: new ObjectId(child.user.id),
      value: 120,
      unit: "mg/dL",
    });
    expect(stored.measuredAt.toISOString()).toBe(MEASURED_AT);
    expect(stored.createdAt).toBeInstanceOf(Date);
    expect(await countReadings(profileId)).toBe(before + 1);
  }, 20000);

  it("registra una lectura del tutor en un perfil vinculado", async () => {
    const { tutor, profileId } = await createLinkedChild();
    const before = await countReadings(profileId);

    const response = await postGlucose(tutor.token, {
      ...validBody({ value: 140 }),
      childProfileId: profileId,
    });

    expect(response.status).toBe(201);
    expect(response.body.record).toMatchObject({
      childProfileId: profileId,
      createdBy: tutor.user.id,
      value: 140,
      unit: "mg/dL",
      measuredAt: MEASURED_AT,
    });

    const stored = await collections.glucoseRecords.findOne({
      _id: new ObjectId(response.body.record.id),
    });

    expect(stored).toMatchObject({
      childProfileId: new ObjectId(profileId),
      createdBy: new ObjectId(tutor.user.id),
      value: 140,
      unit: "mg/dL",
    });
    expect(stored.measuredAt.toISOString()).toBe(MEASURED_AT);
    expect(await countReadings(profileId)).toBe(before + 1);
  }, 20000);

  it("consulta las lecturas como menor titular y como tutor vinculado, ordenadas por fecha", async () => {
    const { tutor, child, profileId } = await createLinkedChild();

    const older = await postGlucose(
      child.token,
      validBody({ value: 110, measuredAt: "2026-12-14T08:00:00.000Z" }),
    );
    const newer = await postGlucose(tutor.token, {
      ...validBody({ value: 140, measuredAt: "2026-12-14T20:00:00.000Z" }),
      childProfileId: profileId,
    });

    expect(older.status).toBe(201);
    expect(newer.status).toBe(201);

    const childList = await getGlucose(child.token);

    expect(childList.status).toBe(200);
    expect(childList.body.records.map((record) => record.id)).toEqual([
      newer.body.record.id,
      older.body.record.id,
    ]);
    expect(childList.body.records[0]).toMatchObject({
      childProfileId: profileId,
      createdBy: tutor.user.id,
      value: 140,
      unit: "mg/dL",
    });

    const tutorList = await getGlucose(tutor.token, profileId);

    expect(tutorList.status).toBe(200);
    expect(tutorList.body.records.map((record) => record.id)).toEqual([
      newer.body.record.id,
      older.body.record.id,
    ]);

    const otherTutor = await createUser("tutor");
    const foreignList = await getGlucose(otherTutor.token, profileId);

    expect(foreignList.status).toBe(404);
    expect(foreignList.body.code).toBe("PROFILE_NOT_FOUND");

    const anonymousList = await getGlucose(null, profileId);

    expect(anonymousList.status).toBe(401);
  }, 20000);

  it("no permite que un menor registre en otro perfil aunque envíe su identificador", async () => {
    const own = await createLinkedChild();
    const other = await createLinkedChild({ nickname: "Mateo" });
    const ownBefore = await countReadings(own.profileId);
    const otherBefore = await countReadings(other.profileId);

    const response = await postGlucose(own.child.token, {
      ...validBody(),
      childProfileId: other.profileId,
    });

    expect(response.status).toBe(201);
    expect(response.body.record.childProfileId).toBe(own.profileId);
    expect(response.body.record.createdBy).toBe(own.child.user.id);
    expect(await countReadings(own.profileId)).toBe(ownBefore + 1);
    expect(await countReadings(other.profileId)).toBe(otherBefore);
  }, 20000);

  it("no permite que un tutor registre en un perfil que no tiene vinculado", async () => {
    const own = await createLinkedChild();
    const other = await createLinkedChild({ nickname: "Mateo" });
    const ownBefore = await countReadings(own.profileId);
    const otherBefore = await countReadings(other.profileId);

    const response = await postGlucose(own.tutor.token, {
      ...validBody(),
      childProfileId: other.profileId,
    });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("PROFILE_NOT_FOUND");
    expect(await countReadings(own.profileId)).toBe(ownBefore);
    expect(await countReadings(other.profileId)).toBe(otherBefore);
  }, 20000);

  it("ignora un createdBy del cuerpo y usa el autor del token", async () => {
    const { child } = await createLinkedChild();
    const spoofedAuthorId = new ObjectId().toString();

    const response = await postGlucose(child.token, {
      ...validBody(),
      createdBy: spoofedAuthorId,
      authorId: spoofedAuthorId,
    });

    expect(response.status).toBe(201);
    expect(response.body.record.createdBy).toBe(child.user.id);
    expect(response.body.record.createdBy).not.toBe(spoofedAuthorId);

    const stored = await collections.glucoseRecords.findOne({
      _id: new ObjectId(response.body.record.id),
    });

    expect(stored.createdBy.toString()).toBe(child.user.id);
    expect(stored.createdBy.toString()).not.toBe(spoofedAuthorId);
  }, 20000);

  it("rechaza un perfil infantil inexistente", async () => {
    const { tutor } = await createLinkedChild();
    const missingProfileId = new ObjectId().toString();

    const response = await postGlucose(tutor.token, {
      ...validBody(),
      childProfileId: missingProfileId,
    });

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("PROFILE_NOT_FOUND");
    expect(await countReadings(missingProfileId)).toBe(0);
  }, 20000);

  it("rechaza valores ausentes, vacíos, no numéricos o no positivos sin guardar", async () => {
    const { child, profileId } = await createLinkedChild();
    const before = await countReadings(profileId);
    const invalidValues = [
      undefined,
      "",
      " ",
      null,
      "120",
      true,
      [],
      0,
      -5,
    ];

    for (const value of invalidValues) {
      const body = validBody({ value });

      if (value === undefined) {
        delete body.value;
      }

      const response = await postGlucose(child.token, body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_GLUCOSE_RECORD");
    }

    expect(await countReadings(profileId)).toBe(before);
  }, 20000);

  it("rechaza unidades ausentes o no admitidas sin guardar", async () => {
    const { child, profileId } = await createLinkedChild();
    const before = await countReadings(profileId);
    const invalidUnits = [undefined, "", "g/L", "MG/DL", "mmol/L", 120];

    for (const unit of invalidUnits) {
      const body = validBody({ unit });

      if (unit === undefined) {
        delete body.unit;
      }

      const response = await postGlucose(child.token, body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_GLUCOSE_RECORD");
    }

    expect(await countReadings(profileId)).toBe(before);
  }, 20000);

  it("rechaza fechas ausentes o inválidas sin guardar", async () => {
    const { child, profileId } = await createLinkedChild();
    const before = await countReadings(profileId);
    const invalidDates = [
      undefined,
      "",
      null,
      "2026-12-14",
      "2026-12-14T09:45:00",
      "no-es-una-fecha",
    ];

    for (const measuredAt of invalidDates) {
      const body = validBody({ measuredAt });

      if (measuredAt === undefined) {
        delete body.measuredAt;
      }

      const response = await postGlucose(child.token, body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_GLUCOSE_RECORD");
    }

    expect(await countReadings(profileId)).toBe(before);
  }, 20000);

  it("rechaza peticiones no autenticadas sin guardar", async () => {
    const { profileId } = await createLinkedChild();
    const before = await countReadings(profileId);

    const response = await postGlucose(null, {
      ...validBody(),
      childProfileId: profileId,
    });

    expect(response.status).toBe(401);
    expect(response.body.status).toBe("error");
    expect(await countReadings(profileId)).toBe(before);
  }, 20000);

  it("no guarda ninguna lectura cuando un conjunto de peticiones se rechaza", async () => {
    const { tutor, child, profileId } = await createLinkedChild();
    const missingProfileId = new ObjectId().toString();
    const baseline = await collections.glucoseRecords.countDocuments({});
    const rejectedRequests = [
      { token: null, body: validBody(), status: 401 },
      {
        token: child.token,
        body: { unit: "mg/dL", measuredAt: MEASURED_AT },
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      },
      {
        token: child.token,
        body: validBody({ value: true }),
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      },
      {
        token: child.token,
        body: validBody({ unit: "g/L" }),
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      },
      {
        token: child.token,
        body: validBody({ measuredAt: "2026-12-14" }),
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      },
      {
        token: tutor.token,
        body: validBody(),
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      },
      {
        token: tutor.token,
        body: { ...validBody(), childProfileId: missingProfileId },
        status: 404,
        code: "PROFILE_NOT_FOUND",
      },
    ];

    for (const { token, body, status, code } of rejectedRequests) {
      const response = await postGlucose(token, body);

      expect(response.status).toBe(status);

      if (code) {
        expect(response.body.code).toBe(code);
      }
    }

    expect(await collections.glucoseRecords.countDocuments({})).toBe(baseline);
    expect(await countReadings(profileId)).toBe(0);
  }, 20000);

  it("conserva la lectura después de cerrar y restablecer la conexión", async () => {
    const { child, profileId } = await createLinkedChild();

    const response = await postGlucose(child.token, validBody({ value: 145 }));

    expect(response.status).toBe(201);

    const recordId = response.body.record.id;
    const expectedRecord = response.body.record;

    await database.close();
    connected = false;
    database = await connectDatabase(databaseUri);
    connected = true;
    collections = getModelCollections(database);
    app = createApp(database);

    const stored = await collections.glucoseRecords.findOne({
      _id: new ObjectId(recordId),
    });

    expect(stored).toMatchObject({
      childProfileId: new ObjectId(profileId),
      createdBy: new ObjectId(child.user.id),
      value: 145,
      unit: "mg/dL",
    });
    expect(stored.measuredAt.toISOString()).toBe(MEASURED_AT);
    expect(stored.createdAt.toISOString()).toBe(expectedRecord.createdAt);

    const afterReconnect = await postGlucose(
      child.token,
      validBody({ value: 150 }),
    );

    expect(afterReconnect.status).toBe(201);
    expect(await countReadings(profileId)).toBe(2);
  }, 20000);
});
