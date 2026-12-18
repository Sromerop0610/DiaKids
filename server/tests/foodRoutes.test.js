import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";

const JWT_SECRET = "test-secret";

const childId = new ObjectId();
const tutorId = new ObjectId();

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
const tutorToken = tokenFor(tutorId, "tutor");

function foodDocument(overrides = {}) {
  return {
    _id: new ObjectId(),
    slug: "manzana",
    name: "Manzana",
    category: "fruta",
    portionLabel: "1 manzana mediana (150 g)",
    carbsPerPortion: 15,
    createdAt: new Date("2026-12-15T09:00:00.000Z"),
    updatedAt: new Date("2026-12-15T09:00:00.000Z"),
    ...overrides,
  };
}

function createDatabase(foods) {
  const foodsCollection = {
    find: vi.fn(() => ({
      sort: vi.fn(() => ({
        toArray: vi.fn(() => Promise.resolve([...foods])),
      })),
    })),
  };

  return {
    database: {
      db: {
        collection: vi.fn((name) =>
          name === "foods" ? foodsCollection : {},
        ),
      },
    },
    foodsCollection,
  };
}

describe("Foods API", () => {
  it("devuelve el catálogo en orden de pantalla a niño y tutor", async () => {
    const foods = [
      foodDocument({ slug: "almendras", name: "Almendras", category: "merienda" }),
      foodDocument({ slug: "manzana", name: "Manzana", category: "fruta" }),
      foodDocument({ slug: "yogur-natural", name: "Yogur natural", category: "desayuno" }),
      foodDocument({ slug: "arroz-blanco-cocido", name: "Arroz blanco cocido", category: "comida" }),
      foodDocument({ slug: "leche-entera-vaso", name: "Leche entera", category: "desayuno", portionLabel: "1 vaso (200 ml)", carbsPerPortion: 10 }),
    ];

    for (const token of [childToken, tutorToken]) {
      const { database, foodsCollection } = createDatabase(foods);
      const app = createApp(database);

      const response = await request(app)
        .get("/api/foods")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.headers["cache-control"]).toBe("no-store");
      expect(response.body.status).toBe("ok");
      expect(response.body.foods.map(({ name }) => name)).toEqual([
        "Leche entera",
        "Yogur natural",
        "Manzana",
        "Arroz blanco cocido",
        "Almendras",
      ]);
      expect(response.body.foods[0]).toEqual({
        id: foods[4]._id.toString(),
        slug: "leche-entera-vaso",
        name: "Leche entera",
        category: "desayuno",
        portionLabel: "1 vaso (200 ml)",
        carbsPerPortion: 10,
      });
      expect(response.body.foods[0]).not.toHaveProperty("_id");
      expect(response.body.foods[0]).not.toHaveProperty("createdAt");

      expect(foodsCollection.find).toHaveBeenCalledWith({});
      expect(foodsCollection.find.mock.results[0].value.sort).toHaveBeenCalledWith({
        category: 1,
        name: 1,
      });
    }
  });

  it("devuelve un catálogo vacío sin error", async () => {
    const { database } = createDatabase([]);
    const app = createApp(database);

    const response = await request(app)
      .get("/api/foods")
      .set("Authorization", `Bearer ${childToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", foods: [] });
  });

  it("responde 401 sin sesión o con un token no válido", async () => {
    const { database } = createDatabase([]);
    const app = createApp(database);

    const anonymous = await request(app).get("/api/foods");
    const invalid = await request(app)
      .get("/api/foods")
      .set("Authorization", "Bearer token-no-valido");

    expect(anonymous.status).toBe(401);
    expect(anonymous.body).toEqual({
      status: "error",
      message: "No autenticado",
    });
    expect(invalid.status).toBe(401);
  });

  it("rechaza la consulta si la colección de alimentos no es válida", async () => {
    const app = createApp({ db: { collection: vi.fn(() => ({})) } });

    const response = await request(app)
      .get("/api/foods")
      .set("Authorization", `Bearer ${childToken}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      status: "error",
      message: "Error interno del servidor",
    });
  });
});
