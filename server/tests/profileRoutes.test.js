import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { GUARDIAN_CHILD_LINK_STATUS } from "../src/models/guardianChildLink.js";

const JWT_SECRET = "test-secret";

const tutorId = new ObjectId();
const childId = new ObjectId();
const otherChildId = new ObjectId();
const childProfileId = new ObjectId();

beforeAll(() => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.JWT_EXPIRES_IN = "1h";
  process.env.LINK_CODE_SECRET = "test-link-code-secret-1234567890";
});

function tokenFor(userId, role) {
  return jwt.sign(
    { sub: userId.toString(), role, username: role },
    JWT_SECRET,
    { expiresIn: "1h" },
  );
}

const tutorToken = tokenFor(tutorId, "tutor");
const childToken = tokenFor(childId, "nino");
const otherChildToken = tokenFor(otherChildId, "nino");

function createDatabase(overrides = {}) {
  const collections = {
    users: overrides.users ?? {},
    childProfiles: overrides.childProfiles ?? {},
    linkInvitations: overrides.linkInvitations ?? {},
    guardianChildLinks: overrides.guardianChildLinks ?? {},
  };

  return {
    users: collections.users,
    db: {
      collection: vi.fn((name) => collections[name]),
    },
  };
}

function activeProfile(overrides = {}) {
  return {
    _id: childProfileId,
    nickname: "Lucía",
    userId: childId,
    createdBy: tutorId,
    createdAt: new Date("2026-12-11T10:00:00.000Z"),
    updatedAt: new Date("2026-12-11T10:00:00.000Z"),
    ...overrides,
  };
}

function activeLink(overrides = {}) {
  return {
    guardianId: tutorId,
    childProfileId,
    status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    ...overrides,
  };
}

describe("Profile API", () => {
  it("devuelve 401 sin token en las rutas protegidas", async () => {
    const app = createApp(createDatabase());
    const client = request(app);
    const requests = [
      client.post("/api/profiles/children").send({ nickname: "Lucía" }),
      client.get("/api/profiles/children"),
      client.get(`/api/profiles/children/${childProfileId}`),
      client.post("/api/profiles/link").send({ code: "ABCD2345" }),
      client.get("/api/profiles/me"),
    ];

    for (const response of await Promise.all(requests)) {
      expect(response.status).toBe(401);
      expect(response.body.status).toBe("error");
    }
  });

  it("devuelve 403 cuando el rol no puede usar la ruta", async () => {
    const app = createApp(createDatabase());

    const childCreates = await request(app)
      .post("/api/profiles/children")
      .set("Authorization", `Bearer ${childToken}`)
      .send({ nickname: "Lucía" });
    const childLists = await request(app)
      .get("/api/profiles/children")
      .set("Authorization", `Bearer ${childToken}`);
    const childUpdates = await request(app)
      .patch(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${childToken}`)
      .send({ nickname: "Lucía" });
    const tutorRedeems = await request(app)
      .post("/api/profiles/link")
      .set("Authorization", `Bearer ${tutorToken}`)
      .send({ code: "ABCD2345" });
    const tutorReadsMine = await request(app)
      .get("/api/profiles/me")
      .set("Authorization", `Bearer ${tutorToken}`);

    for (const response of [
      childCreates,
      childLists,
      childUpdates,
      tutorRedeems,
      tutorReadsMine,
    ]) {
      expect(response.status).toBe(403);
      expect(response.body).toMatchObject({
        status: "error",
        message: "No autorizado",
      });
    }
  });

  it("crea el perfil con la identidad del token e ignora guardianId del cuerpo", async () => {
    const users = {
      findOne: vi.fn().mockResolvedValue({ _id: tutorId, role: "tutor" }),
    };
    const linkInvitations = {
      insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
      deleteOne: vi.fn(),
    };
    const childProfiles = {
      insertOne: vi.fn().mockResolvedValue({ insertedId: childProfileId }),
    };
    const database = createDatabase({
      users,
      linkInvitations,
      childProfiles,
    });

    const response = await request(createApp(database))
      .post("/api/profiles/children")
      .set("Authorization", `Bearer ${tutorToken}`)
      .send({ nickname: "  Lucía  ", guardianId: otherChildId.toString() });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      status: "ok",
      profile: { nickname: "Lucía", linked: false },
      invitation: { code: expect.any(String) },
    });
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.body.profile).not.toHaveProperty("userId");
    expect(response.body.profile).not.toHaveProperty("createdBy");
    expect(response.body.invitation).not.toHaveProperty("tokenHash");
    expect(response.body.profile.id).toBeTypeOf("string");

    expect(users.findOne).toHaveBeenCalledWith({
      _id: tutorId,
      role: "tutor",
    });
    expect(childProfiles.insertOne).toHaveBeenCalledOnce();

    const insertedInvitation = linkInvitations.insertOne.mock.calls[0][0];

    expect(insertedInvitation.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(insertedInvitation.tokenHash).not.toBe(
      response.body.invitation.code,
    );
  });

  it("canjea el código con la identidad del token e ignora childId del cuerpo", async () => {
    const users = {
      findOne: vi.fn().mockResolvedValue({ _id: childId, role: "nino" }),
    };
    const childProfiles = {
      findOne: vi.fn().mockResolvedValue(null),
      findOneAndUpdate: vi.fn().mockResolvedValue(activeProfile()),
      updateOne: vi.fn(),
    };
    const linkInvitations = {
      findOneAndUpdate: vi.fn().mockResolvedValue({
        _id: new ObjectId(),
        childProfileId,
        createdBy: tutorId,
      }),
      updateOne: vi.fn(),
    };
    const guardianChildLinks = {
      findOneAndUpdate: vi.fn().mockResolvedValue(activeLink()),
    };
    const database = createDatabase({
      users,
      childProfiles,
      linkInvitations,
      guardianChildLinks,
    });

    const response = await request(createApp(database))
      .post("/api/profiles/link")
      .set("Authorization", `Bearer ${childToken}`)
      .send({ code: "abcd-2345", childId: otherChildId.toString() });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: "ok",
      profile: { id: childProfileId.toString(), nickname: "Lucía" },
    });
    expect(response.body.profile).not.toHaveProperty("userId");
    expect(users.findOne).toHaveBeenCalledWith({ _id: childId, role: "nino" });
    expect(childProfiles.findOne).toHaveBeenCalledWith({ userId: childId });
    expect(guardianChildLinks.findOneAndUpdate).toHaveBeenCalledOnce();
  });

  it("lista solo los perfiles con vínculo activo", async () => {
    const guardianChildLinks = {
      find: vi.fn().mockReturnValue({
        toArray: vi
          .fn()
          .mockResolvedValue([activeLink(), activeLink({ childProfileId: otherChildId })]),
      }),
    };
    const childProfiles = {
      find: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          toArray: vi.fn().mockResolvedValue([activeProfile()]),
        }),
      }),
    };
    const database = createDatabase({ guardianChildLinks, childProfiles });

    const response = await request(createApp(database))
      .get("/api/profiles/children")
      .set("Authorization", `Bearer ${tutorToken}`);

    expect(response.status).toBe(200);
    expect(response.body.profiles).toHaveLength(1);
    expect(guardianChildLinks.find).toHaveBeenCalledWith({
      guardianId: tutorId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    });
    expect(childProfiles.find).toHaveBeenCalledWith({
      _id: { $in: [childProfileId, otherChildId] },
    });
  });

  it("devuelve 404 a un tutor sin vínculo sin consultar el perfil", async () => {
    const guardianChildLinks = {
      findOne: vi.fn().mockResolvedValue(null),
    };
    const childProfiles = { findOne: vi.fn() };
    const database = createDatabase({ guardianChildLinks, childProfiles });

    const response = await request(createApp(database))
      .get(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${tutorToken}`);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      status: "error",
      code: "PROFILE_NOT_FOUND",
    });
    expect(childProfiles.findOne).not.toHaveBeenCalled();
  });

  it("devuelve el perfil a un tutor vinculado", async () => {
    const guardianChildLinks = {
      findOne: vi.fn().mockResolvedValue(activeLink()),
    };
    const childProfiles = {
      findOne: vi.fn().mockResolvedValue(activeProfile()),
    };
    const database = createDatabase({ guardianChildLinks, childProfiles });

    const response = await request(createApp(database))
      .get(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${tutorToken}`);

    expect(response.status).toBe(200);
    expect(response.body.profile).toMatchObject({
      id: childProfileId.toString(),
      nickname: "Lucía",
      linked: true,
    });
    expect(guardianChildLinks.findOne).toHaveBeenCalledWith({
      guardianId: tutorId,
      childProfileId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    });
  });

  it("deja a un niño/a consultar solo su propio perfil", async () => {
    const childProfiles = {
      findOne: vi.fn().mockImplementation(({ userId }) =>
        userId.equals(childId) ? Promise.resolve(activeProfile()) : Promise.resolve(null),
      ),
    };
    const database = createDatabase({ childProfiles });
    const app = createApp(database);

    const own = await request(app)
      .get(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${childToken}`);
    const other = await request(app)
      .get(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${otherChildToken}`);

    expect(own.status).toBe(200);
    expect(own.body.profile.id).toBe(childProfileId.toString());
    expect(childProfiles.findOne).toHaveBeenCalledWith({
      _id: childProfileId,
      userId: childId,
    });
    expect(other.status).toBe(404);
  });

  it("devuelve 404 con un identificador inválido", async () => {
    const guardianChildLinks = { findOne: vi.fn() };
    const database = createDatabase({ guardianChildLinks });

    const response = await request(createApp(database))
      .get("/api/profiles/children/no-es-un-id")
      .set("Authorization", `Bearer ${tutorToken}`);

    expect(response.status).toBe(404);
    expect(guardianChildLinks.findOne).not.toHaveBeenCalled();
  });

  it("actualiza el apodo de un perfil vinculado", async () => {
    const guardianChildLinks = {
      findOne: vi.fn().mockResolvedValue(activeLink()),
    };
    const childProfiles = {
      findOneAndUpdate: vi
        .fn()
        .mockResolvedValue(activeProfile({ nickname: "Nuevo apodo" })),
    };
    const database = createDatabase({ guardianChildLinks, childProfiles });

    const response = await request(createApp(database))
      .patch(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${tutorToken}`)
      .send({ nickname: "  Nuevo   apodo  " });

    expect(response.status).toBe(200);
    expect(response.body.profile.nickname).toBe("Nuevo apodo");
    expect(childProfiles.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: childProfileId },
      {
        $set: {
          nickname: "Nuevo apodo",
          updatedAt: expect.any(Date),
        },
      },
      { returnDocument: "after" },
    );
  });

  it("rechaza actualizar sin vínculo activo o con apodo inválido", async () => {
    const withoutLink = createDatabase({
      guardianChildLinks: { findOne: vi.fn().mockResolvedValue(null) },
      childProfiles: { findOneAndUpdate: vi.fn() },
    });
    const linked = createDatabase({
      guardianChildLinks: { findOne: vi.fn().mockResolvedValue(activeLink()) },
      childProfiles: { findOneAndUpdate: vi.fn() },
    });

    const notLinked = await request(createApp(withoutLink))
      .patch(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${tutorToken}`)
      .send({ nickname: "Lucía" });
    const invalidNickname = await request(createApp(linked))
      .patch(`/api/profiles/children/${childProfileId}`)
      .set("Authorization", `Bearer ${tutorToken}`)
      .send({ nickname: "   " });

    expect(notLinked.status).toBe(404);
    expect(withoutLink.db.collection("childProfiles").findOneAndUpdate).not.toHaveBeenCalled();
    expect(invalidNickname.status).toBe(400);
    expect(invalidNickname.body.code).toBe("INVALID_CHILD_PROFILE");
    expect(linked.db.collection("childProfiles").findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("devuelve el perfil propio en /me", async () => {
    const childProfiles = {
      findOne: vi.fn().mockResolvedValue(activeProfile()),
    };
    const database = createDatabase({ childProfiles });

    const response = await request(createApp(database))
      .get("/api/profiles/me")
      .set("Authorization", `Bearer ${childToken}`);

    expect(response.status).toBe(200);
    expect(response.body.profile.id).toBe(childProfileId.toString());
    expect(childProfiles.findOne).toHaveBeenCalledWith({ userId: childId });
  });

  it("rechaza un código con formato inválido sin tocar la base", async () => {
    const users = {
      findOne: vi.fn().mockResolvedValue({ _id: childId, role: "nino" }),
    };
    const linkInvitations = { findOneAndUpdate: vi.fn() };
    const database = createDatabase({ users, linkInvitations });

    const response = await request(createApp(database))
      .post("/api/profiles/link")
      .set("Authorization", `Bearer ${childToken}`)
      .send({ code: "abc" });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      status: "error",
      code: "INVALID_LINK_CODE",
    });
    expect(linkInvitations.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("rechaza una invitación usada, caducada o inexistente con el mismo mensaje", async () => {
    const users = {
      findOne: vi.fn().mockResolvedValue({ _id: childId, role: "nino" }),
    };
    const childProfiles = { findOne: vi.fn().mockResolvedValue(null) };
    const linkInvitations = { findOneAndUpdate: vi.fn().mockResolvedValue(null) };
    const database = createDatabase({ users, childProfiles, linkInvitations });

    const response = await request(createApp(database))
      .post("/api/profiles/link")
      .set("Authorization", `Bearer ${childToken}`)
      .send({ code: "ABCD2345" });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      status: "error",
      code: "INVALID_LINK_CODE",
      message: "Código de vinculación inválido o caducado",
    });
  });

  it("rechaza una cuenta infantil que ya tiene perfil sin consumir la invitación", async () => {
    const users = {
      findOne: vi.fn().mockResolvedValue({ _id: childId, role: "nino" }),
    };
    const childProfiles = {
      findOne: vi.fn().mockResolvedValue(activeProfile()),
    };
    const linkInvitations = { findOneAndUpdate: vi.fn() };
    const database = createDatabase({ users, childProfiles, linkInvitations });

    const response = await request(createApp(database))
      .post("/api/profiles/link")
      .set("Authorization", `Bearer ${childToken}`)
      .send({ code: "ABCD2345" });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("CHILD_ALREADY_HAS_PROFILE");
    expect(linkInvitations.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("rechaza un perfil que ya fue vinculado", async () => {
    const users = {
      findOne: vi.fn().mockResolvedValue({ _id: childId, role: "nino" }),
    };
    const childProfiles = {
      findOne: vi.fn().mockResolvedValue(null),
      findOneAndUpdate: vi.fn().mockResolvedValue(null),
      updateOne: vi.fn(),
    };
    const linkInvitations = {
      findOneAndUpdate: vi.fn().mockResolvedValue({
        _id: new ObjectId(),
        childProfileId,
        createdBy: tutorId,
      }),
      updateOne: vi.fn(),
    };
    const database = createDatabase({
      users,
      childProfiles,
      linkInvitations,
      guardianChildLinks: { findOneAndUpdate: vi.fn() },
    });

    const response = await request(createApp(database))
      .post("/api/profiles/link")
      .set("Authorization", `Bearer ${childToken}`)
      .send({ code: "ABCD2345" });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe("CHILD_PROFILE_ALREADY_LINKED");
    expect(database.db.collection("guardianChildLinks").findOneAndUpdate).not.toHaveBeenCalled();
  });
});
