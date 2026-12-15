import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { GUARDIAN_CHILD_LINK_STATUS } from "../src/models/guardianChildLink.js";

const JWT_SECRET = "test-secret";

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

const eatenAt = new Date(Date.now() - 60_000).toISOString();

function matchesFilter(document, filter) {
  return Object.entries(filter).every(([key, expected]) => {
    const value = document[key];

    if (expected && typeof expected === "object" && "$in" in expected) {
      return expected.$in.some(
        (candidate) => value instanceof ObjectId && candidate.equals(value),
      );
    }

    if (expected instanceof ObjectId) {
      return value instanceof ObjectId && expected.equals(value);
    }

    return value === expected;
  });
}

function fakeCollection(documents) {
  return {
    documents,
    findOne: vi.fn(
      async (filter) =>
        documents.find((document) => matchesFilter(document, filter)) ?? null,
    ),
    find: vi.fn((filter) => ({
      toArray: vi.fn(async () =>
        documents.filter((document) => matchesFilter(document, filter)),
      ),
    })),
    insertOne: vi.fn(async (document) => {
      documents.push(document);
      return { insertedId: document._id };
    }),
  };
}

function createContext() {
  const ids = {
    childUserId: new ObjectId(),
    tutorUserId: new ObjectId(),
    otherTutorId: new ObjectId(),
    childProfileId: new ObjectId(),
    otherProfileId: new ObjectId(),
    appleId: new ObjectId(),
  };

  const collections = {
    users: fakeCollection([
      { _id: ids.childUserId, role: "nino" },
      { _id: ids.tutorUserId, role: "tutor" },
      { _id: ids.otherTutorId, role: "tutor" },
    ]),
    childProfiles: fakeCollection([
      { _id: ids.childProfileId, userId: ids.childUserId, nickname: "Lucía" },
    ]),
    guardianChildLinks: fakeCollection([
      {
        guardianId: ids.tutorUserId,
        childProfileId: ids.childProfileId,
        status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
      },
      {
        guardianId: ids.otherTutorId,
        childProfileId: ids.childProfileId,
        status: GUARDIAN_CHILD_LINK_STATUS.REVOKED,
      },
    ]),
    foods: fakeCollection([
      {
        _id: ids.appleId,
        slug: "manzana",
        name: "Manzana",
        portionLabel: "1 manzana mediana (150 g)",
        carbsPerPortion: 15,
      },
    ]),
    meals: fakeCollection([]),
  };

  const database = {
    users: collections.users,
    db: {
      collection: vi.fn((name) => collections[name] ?? {}),
    },
  };

  return { ids, collections, app: createApp(database) };
}

describe("POST /api/meals", () => {
  it("el niño crea una comida para su perfil y recibe la instantánea serializada", async () => {
    const context = createContext();
    const childTokenForContext = tokenFor(context.ids.childUserId, "nino");

    const response = await request(context.app)
      .post("/api/meals")
      .set("Authorization", `Bearer ${childTokenForContext}`)
      .send({
        eatenAt,
        items: [{ foodId: context.ids.appleId.toString(), portions: 1.5 }],
      });

    expect(response.status).toBe(201);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.body).toEqual({
      status: "ok",
      meal: {
        id: expect.any(String),
        childProfileId: context.ids.childProfileId.toString(),
        createdBy: context.ids.childUserId.toString(),
        eatenAt,
        items: [
          {
            foodId: context.ids.appleId.toString(),
            name: "Manzana",
            portionLabel: "1 manzana mediana (150 g)",
            carbsPerPortion: 15,
            portions: 1.5,
            carbs: 22.5,
          },
        ],
        totalCarbs: 22.5,
        createdAt: expect.any(String),
      },
    });
    expect(response.body.meal).not.toHaveProperty("_id");
    expect(context.collections.meals.documents).toHaveLength(1);
  });

  it("el tutor vinculado crea la comida indicando childProfileId y queda como autor", async () => {
    const context = createContext();
    const tutorToken = tokenFor(context.ids.tutorUserId, "tutor");

    const response = await request(context.app)
      .post("/api/meals")
      .set("Authorization", `Bearer ${tutorToken}`)
      .send({
        childProfileId: context.ids.childProfileId.toString(),
        eatenAt,
        items: [{ foodId: context.ids.appleId.toString(), portions: 2 }],
      });

    expect(response.status).toBe(201);
    expect(response.body.meal.childProfileId).toBe(
      context.ids.childProfileId.toString(),
    );
    expect(response.body.meal.createdBy).toBe(
      context.ids.tutorUserId.toString(),
    );
    expect(response.body.meal.totalCarbs).toBe(30);
    expect(context.collections.meals.documents).toHaveLength(1);
  });

  it("ignora los campos de instantánea o autor que envíe la petición", async () => {
    const context = createContext();
    const otherUserId = new ObjectId();

    const response = await request(context.app)
      .post("/api/meals")
      .set("Authorization", `Bearer ${tokenFor(context.ids.childUserId, "nino")}`)
      .send({
        createdBy: otherUserId.toString(),
        totalCarbs: 1,
        eatenAt,
        items: [
          {
            foodId: context.ids.appleId.toString(),
            portions: 1,
            name: "Galleta",
            portionLabel: "1 unidad",
            carbsPerPortion: 99,
            carbs: 0,
          },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.meal.createdBy).toBe(
      context.ids.childUserId.toString(),
    );
    expect(response.body.meal.totalCarbs).toBe(15);
    expect(response.body.meal.items[0]).toMatchObject({
      name: "Manzana",
      portionLabel: "1 manzana mediana (150 g)",
      carbsPerPortion: 15,
      carbs: 15,
    });
  });

  it("responde 401 sin sesión o con un token no válido", async () => {
    const context = createContext();
    const body = {
      eatenAt,
      items: [{ foodId: context.ids.appleId.toString(), portions: 1 }],
    };

    const anonymous = await request(context.app).post("/api/meals").send(body);
    const invalid = await request(context.app)
      .post("/api/meals")
      .set("Authorization", "Bearer token-no-valido")
      .send(body);

    expect(anonymous.status).toBe(401);
    expect(anonymous.body).toEqual({
      status: "error",
      message: "No autenticado",
    });
    expect(invalid.status).toBe(401);
    expect(context.collections.meals.documents).toHaveLength(0);
  });

  it("rechaza con 403 si el niño indica el childProfileId de otro menor", async () => {
    const context = createContext();

    const response = await request(context.app)
      .post("/api/meals")
      .set("Authorization", `Bearer ${tokenFor(context.ids.childUserId, "nino")}`)
      .send({
        childProfileId: context.ids.otherProfileId.toString(),
        eatenAt,
        items: [{ foodId: context.ids.appleId.toString(), portions: 1 }],
      });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      status: "error",
      message: "No autorizado",
      code: "NOT_AUTHORIZED",
    });
    expect(context.collections.meals.documents).toHaveLength(0);
  });

  it("responde 404 si el tutor no tiene vínculo activo con el menor", async () => {
    const context = createContext();
    const otherTutorToken = tokenFor(context.ids.otherTutorId, "tutor");

    const response = await request(context.app)
      .post("/api/meals")
      .set("Authorization", `Bearer ${otherTutorToken}`)
      .send({
        childProfileId: context.ids.childProfileId.toString(),
        eatenAt,
        items: [{ foodId: context.ids.appleId.toString(), portions: 1 }],
      });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: "error",
      message: "Perfil no encontrado",
      code: "PROFILE_NOT_FOUND",
    });
    expect(context.collections.meals.documents).toHaveLength(0);
  });

  it("responde 400 si el tutor no indica un childProfileId válido", async () => {
    const context = createContext();
    const tutorToken = tokenFor(context.ids.tutorUserId, "tutor");

    for (const childProfileId of [undefined, "no-es-un-id"]) {
      const response = await request(context.app)
        .post("/api/meals")
        .set("Authorization", `Bearer ${tutorToken}`)
        .send({
          childProfileId,
          eatenAt,
          items: [{ foodId: context.ids.appleId.toString(), portions: 1 }],
        });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        status: "error",
        message: "El perfil del menor no es válido",
        code: "INVALID_CHILD_PROFILE",
      });
    }

    expect(context.collections.meals.documents).toHaveLength(0);
  });

  it("rechaza alimentos fuera del catálogo y cuerpos no válidos sin guardar nada", async () => {
    const context = createContext();

    const cases = [
      {
        body: {
          eatenAt,
          items: [{ foodId: new ObjectId().toString(), portions: 1 }],
        },
        code: "UNKNOWN_FOOD",
      },
      {
        body: {
          eatenAt,
          items: [{ foodId: context.ids.appleId.toString(), portions: 0 }],
        },
        code: "INVALID_MEAL",
      },
      {
        body: {
          eatenAt,
          items: [{ foodId: context.ids.appleId.toString(), portions: 0.24 }],
        },
        code: "INVALID_MEAL",
      },
      {
        body: {
          eatenAt,
          items: [{ foodId: context.ids.appleId.toString(), portions: 21 }],
        },
        code: "INVALID_MEAL",
      },
      {
        body: {
          eatenAt,
          items: [{ foodId: context.ids.appleId.toString(), portions: "1.5" }],
        },
        code: "INVALID_MEAL",
      },
      { body: { eatenAt, items: [] }, code: "INVALID_MEAL" },
      {
        body: {
          eatenAt: "2026-12-15",
          items: [{ foodId: context.ids.appleId.toString(), portions: 1 }],
        },
        code: "INVALID_MEAL",
      },
      {
        body: {
          eatenAt: new Date(Date.now() + 3_600_000).toISOString(),
          items: [{ foodId: context.ids.appleId.toString(), portions: 1 }],
        },
        code: "INVALID_MEAL",
      },
    ];

    for (const testCase of cases) {
      const response = await request(context.app)
        .post("/api/meals")
        .set("Authorization", `Bearer ${tokenFor(context.ids.childUserId, "nino")}`)
        .send(testCase.body);

      expect(response.status).toBe(400);
      expect(response.body.status).toBe("error");
      expect(response.body.code).toBe(testCase.code);
    }

    expect(context.collections.meals.documents).toHaveLength(0);
  });
});
