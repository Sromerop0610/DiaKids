import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { GUARDIAN_CHILD_LINK_STATUS } from "../src/models/guardianChildLink.js";

const JWT_SECRET = "test-secret";

const childId = new ObjectId();
const guardianId = new ObjectId();
const otherChildId = new ObjectId();
const otherGuardianId = new ObjectId();
const childProfileId = new ObjectId();

beforeAll(() => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.JWT_EXPIRES_IN = "1h";
});

function tokenFor(userId, role) {
  return jwt.sign(
    { sub: userId.toString(), role, username: role },
    JWT_SECRET,
    { expiresIn: "1h" },
  );
}

const childToken = tokenFor(childId, "nino");
const tutorToken = tokenFor(guardianId, "tutor");
const otherChildToken = tokenFor(otherChildId, "nino");
const otherTutorToken = tokenFor(otherGuardianId, "tutor");
const adminToken = tokenFor(new ObjectId(), "admin");

function activeProfile(overrides = {}) {
  return {
    _id: childProfileId,
    userId: childId,
    nickname: "Lucía",
    ...overrides,
  };
}

function activeLink(overrides = {}) {
  return {
    guardianId,
    childProfileId,
    status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    ...overrides,
  };
}

function storedRecord(overrides = {}) {
  return {
    _id: new ObjectId(),
    childProfileId,
    createdBy: childId,
    value: 120,
    unit: "mg/dL",
    measuredAt: new Date("2026-12-14T09:45:00.000Z"),
    createdAt: new Date("2026-12-14T09:46:00.000Z"),
    ...overrides,
  };
}

function createDatabase({
  profile = activeProfile(),
  link = activeLink(),
  records = [
    storedRecord({
      value: 140,
      createdBy: guardianId,
      measuredAt: new Date("2026-12-14T20:00:00.000Z"),
      createdAt: new Date("2026-12-14T20:01:00.000Z"),
    }),
    storedRecord(),
  ],
  glucoseRecords = {
    insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
    find: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue(records),
    }),
  },
} = {}) {
  const collections = {
    users: {},
    childProfiles: {
      findOne: vi.fn().mockResolvedValue(profile),
    },
    linkInvitations: {},
    guardianChildLinks: {
      findOne: vi.fn().mockResolvedValue(link),
    },
    glucoseRecords,
  };

  return {
    users: collections.users,
    db: {
      collection: vi.fn((name) => collections[name]),
    },
    collections,
  };
}

function validBody(overrides = {}) {
  return {
    value: 120,
    unit: "mg/dL",
    measuredAt: "2026-12-14T09:45:00.000Z",
    ...overrides,
  };
}

function tutorBody(overrides = {}) {
  return {
    ...validBody(overrides),
    childProfileId: childProfileId.toString(),
  };
}

function postGlucose(app, token, body) {
  return request(app)
    .post("/api/glucose")
    .set("Authorization", `Bearer ${token}`)
    .send(body);
}

function getGlucose(app, token, childProfileId) {
  const call = request(app).get("/api/glucose");

  if (token) {
    call.set("Authorization", `Bearer ${token}`);
  }

  if (childProfileId !== undefined) {
    call.query({ childProfileId });
  }

  return call;
}

describe("POST /api/glucose", () => {
  it("responde 401 sin token y no guarda la lectura", async () => {
    const database = createDatabase();
    const app = createApp(database);

    const response = await request(app).post("/api/glucose").send(validBody());

    expect(response.status).toBe(401);
    expect(response.body.status).toBe("error");
    expect(database.collections.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("responde 403 si el rol no está autorizado", async () => {
    const database = createDatabase();
    const app = createApp(database);

    const response = await postGlucose(app, adminToken, validBody());

    expect(response.status).toBe(403);
    expect(response.body.status).toBe("error");
    expect(database.collections.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("crea una lectura para el menor titular y devuelve 201", async () => {
    const database = createDatabase();
    const app = createApp(database);

    const response = await postGlucose(app, childToken, {
      ...validBody(),
      createdBy: otherGuardianId.toString(),
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      status: "ok",
      record: {
        id: expect.any(String),
        childProfileId: childProfileId.toString(),
        createdBy: childId.toString(),
        value: 120,
        unit: "mg/dL",
        measuredAt: "2026-12-14T09:45:00.000Z",
        createdAt: expect.any(String),
      },
    });
    expect(response.body.record).not.toHaveProperty("_id");

    const saved = database.collections.glucoseRecords.insertOne.mock.calls[0][0];

    expect(saved._id).toBeInstanceOf(ObjectId);
    expect(saved.childProfileId.toString()).toBe(childProfileId.toString());
    expect(saved.createdBy.toString()).toBe(childId.toString());
    expect(saved.createdBy.toString()).not.toBe(otherGuardianId.toString());
  });

  it("crea una lectura para un tutor con vínculo activo", async () => {
    const database = createDatabase({ link: activeLink() });
    const app = createApp(database);

    const response = await postGlucose(
      app,
      tutorToken,
      tutorBody({ value: 140 }),
    );

    expect(response.status).toBe(201);
    expect(response.body.record).toMatchObject({
      childProfileId: childProfileId.toString(),
      createdBy: guardianId.toString(),
      value: 140,
      unit: "mg/dL",
    });
    expect(database.collections.glucoseRecords.insertOne).toHaveBeenCalledOnce();
  });

  it("responde 404 a un tutor sin vínculo activo y no guarda nada", async () => {
    const database = createDatabase({ link: null });
    const app = createApp(database);

    const response = await postGlucose(app, otherTutorToken, tutorBody());

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("PROFILE_NOT_FOUND");
    expect(database.collections.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("responde 404 a un menor que no es titular del perfil", async () => {
    const database = createDatabase({ profile: null });
    const app = createApp(database);

    const response = await postGlucose(app, otherChildToken, validBody());

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("PROFILE_NOT_FOUND");
    expect(database.collections.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("responde 400 con datos ausentes o inválidos y no guarda nada", async () => {
    const invalidBodies = [
      { value: null },
      { value: "" },
      { value: "120" },
      { value: true },
      { unit: null },
      { unit: "g/L" },
      { unit: "mmol/L" },
      { measuredAt: null },
      { measuredAt: "no-es-una-fecha" },
      { measuredAt: "2026-12-14" },
    ];

    for (const invalidBody of invalidBodies) {
      const database = createDatabase();
      const app = createApp(database);

      const response = await postGlucose(app, childToken, {
        ...validBody(),
        ...invalidBody,
      });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe("error");
      expect(response.body.code).toBe("INVALID_GLUCOSE_RECORD");
      expect(
        database.collections.glucoseRecords.insertOne,
      ).not.toHaveBeenCalled();
    }

    const missingBodyDatabase = createDatabase();
    const missingBodyResponse = await postGlucose(
      createApp(missingBodyDatabase),
      childToken,
      {},
    );

    expect(missingBodyResponse.status).toBe(400);
    expect(missingBodyResponse.body.code).toBe("INVALID_GLUCOSE_RECORD");
    expect(
      missingBodyDatabase.collections.glucoseRecords.insertOne,
    ).not.toHaveBeenCalled();
  });

  it("un menor ignora el childProfileId enviado y usa su propio perfil", async () => {
    for (const sentProfileId of [new ObjectId().toString(), "no-es-un-id"]) {
      const database = createDatabase();
      const app = createApp(database);

      const response = await postGlucose(
        app,
        childToken,
        validBody({ childProfileId: sentProfileId }),
      );

      expect(response.status).toBe(201);
      expect(response.body.record.childProfileId).toBe(childProfileId.toString());
      expect(database.collections.childProfiles.findOne).toHaveBeenCalledWith({
        userId: childId,
      });

      const saved = database.collections.glucoseRecords.insertOne.mock.calls[0][0];

      expect(saved.childProfileId.toString()).toBe(childProfileId.toString());
    }
  });

  it("responde 400 a un tutor sin childProfileId o con formato inválido", async () => {
    for (const childProfileId of [undefined, "", "no-es-un-id"]) {
      const database = createDatabase();
      const app = createApp(database);
      const body = { ...validBody(), childProfileId };

      if (childProfileId === undefined) {
        delete body.childProfileId;
      }

      const response = await postGlucose(app, tutorToken, body);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_GLUCOSE_RECORD");
      expect(
        database.collections.glucoseRecords.insertOne,
      ).not.toHaveBeenCalled();
    }
  });
});

describe("GET /api/glucose", () => {
  it("responde 401 sin token y no consulta las lecturas", async () => {
    const database = createDatabase();
    const app = createApp(database);

    const response = await getGlucose(app, null);

    expect(response.status).toBe(401);
    expect(response.body.status).toBe("error");
    expect(database.collections.glucoseRecords.find).not.toHaveBeenCalled();
  });

  it("responde 403 si el rol no está autorizado", async () => {
    const database = createDatabase();
    const app = createApp(database);

    const response = await getGlucose(app, adminToken);

    expect(response.status).toBe(403);
    expect(response.body.status).toBe("error");
    expect(database.collections.glucoseRecords.find).not.toHaveBeenCalled();
  });

  it("devuelve las lecturas del menor titular serializadas y ordenadas por fecha", async () => {
    const database = createDatabase();
    const app = createApp(database);

    const response = await getGlucose(app, childToken);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.records).toHaveLength(2);
    expect(response.body.records[0]).toMatchObject({
      childProfileId: childProfileId.toString(),
      createdBy: guardianId.toString(),
      value: 140,
      unit: "mg/dL",
      measuredAt: "2026-12-14T20:00:00.000Z",
    });
    expect(response.body.records[0]).not.toHaveProperty("_id");
    expect(database.collections.glucoseRecords.find).toHaveBeenCalledWith({
      childProfileId,
    });
    expect(database.collections.childProfiles.findOne).toHaveBeenCalledWith({
      userId: childId,
    });
  });

  it("un menor ignora el childProfileId enviado y consulta las suyas", async () => {
    const database = createDatabase();
    const app = createApp(database);

    const response = await getGlucose(
      app,
      childToken,
      new ObjectId().toString(),
    );

    expect(response.status).toBe(200);
    expect(database.collections.glucoseRecords.find).toHaveBeenCalledWith({
      childProfileId,
    });
  });

  it("devuelve las lecturas a un tutor con vínculo activo", async () => {
    const database = createDatabase({ link: activeLink() });
    const app = createApp(database);

    const response = await getGlucose(
      app,
      tutorToken,
      childProfileId.toString(),
    );

    expect(response.status).toBe(200);
    expect(response.body.records).toHaveLength(2);
    expect(database.collections.glucoseRecords.find).toHaveBeenCalledWith({
      childProfileId,
    });
  });

  it("responde 404 a un tutor sin vínculo activo y no consulta nada", async () => {
    const database = createDatabase({ link: null });
    const app = createApp(database);

    const response = await getGlucose(
      app,
      otherTutorToken,
      childProfileId.toString(),
    );

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("PROFILE_NOT_FOUND");
    expect(database.collections.glucoseRecords.find).not.toHaveBeenCalled();
  });

  it("responde 404 a un menor sin perfil propio", async () => {
    const database = createDatabase({ profile: null });
    const app = createApp(database);

    const response = await getGlucose(app, otherChildToken);

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("PROFILE_NOT_FOUND");
    expect(database.collections.glucoseRecords.find).not.toHaveBeenCalled();
  });

  it("responde 400 a un tutor sin childProfileId o con formato inválido", async () => {
    for (const sentChildProfileId of [undefined, "", "no-es-un-id"]) {
      const database = createDatabase();
      const app = createApp(database);

      const response = await getGlucose(app, tutorToken, sentChildProfileId);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe("INVALID_GLUCOSE_RECORD");
      expect(database.collections.glucoseRecords.find).not.toHaveBeenCalled();
    }
  });
});
