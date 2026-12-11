import request from "supertest";
import { describe, expect, it, vi, beforeAll } from "vitest";
import jwt from "jsonwebtoken";
import { createApp } from "../src/app.js";
import { requireRole } from "../src/middlewares/auth.js";

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret";
  process.env.JWT_EXPIRES_IN = "1h";
});

describe("Auth API", () => {
  describe("POST /api/auth/register", () => {
    it("registra un nino correctamente", async () => {
      const database = {
        users: {
          findOne: vi.fn().mockResolvedValue(null),
          insertOne: vi.fn().mockResolvedValue({ insertedId: "id-nino-1" }),
        },
      };

      const response = await request(createApp(database))
        .post("/api/auth/register")
        .send({ role: "nino", username: "Nino1", password: "secret1", displayName: "Pepe" });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("ok");
      expect(response.body.user).toMatchObject({ role: "nino", username: "nino1", displayName: "Pepe" });
      expect(database.users.insertOne).toHaveBeenCalled();
    });

    it("registra un tutor correctamente", async () => {
      const database = {
        users: {
          findOne: vi.fn().mockResolvedValue(null),
          insertOne: vi.fn().mockResolvedValue({ insertedId: "id-tutor-1" }),
        },
      };

      const response = await request(createApp(database))
        .post("/api/auth/register")
        .send({ role: "tutor", username: "Tutor1", password: "secret1", displayName: "Ana", email: "ANA@MAIL.COM" });

      expect(response.status).toBe(201);
      expect(response.body.status).toBe("ok");
      expect(response.body.user).toMatchObject({ role: "tutor", username: "tutor1", email: "ana@mail.com" });
    });

    it("devuelve 400 si faltan datos", async () => {
      const database = { users: { findOne: vi.fn(), insertOne: vi.fn() } };
      const response = await request(createApp(database))
        .post("/api/auth/register")
        .send({ role: "nino" });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe("error");
    });

    it("devuelve 400 si el username ya existe", async () => {
      const database = {
        users: {
          findOne: vi.fn().mockResolvedValue({ username: "nino1" }),
          insertOne: vi.fn(),
        },
      };
      const response = await request(createApp(database))
        .post("/api/auth/register")
        .send({ role: "nino", username: "nino1", password: "secret1", displayName: "Pepe" });

      expect(response.status).toBe(400);
      expect(response.body.status).toBe("error");
    });
  });

  describe("POST /api/auth/login", () => {
    it("devuelve token y user con credenciales validas", async () => {
      const bcrypt = await import("bcryptjs");
      const hash = await bcrypt.hash("secret1", 10);
      const database = {
        users: {
          findOne: vi.fn().mockResolvedValue({
            _id: "id-1",
            role: "nino",
            username: "nino1",
            displayName: "Pepe",
            passwordHash: hash,
          }),
        },
      };

      const response = await request(createApp(database))
        .post("/api/auth/login")
        .send({ username: "NINO1", password: "secret1" });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ok");
      expect(response.body.token).toBeTypeOf("string");
      expect(response.body.user).toMatchObject({ role: "nino", username: "nino1" });
    });

    it("devuelve 401 si las credenciales son incorrectas", async () => {
      const database = { users: { findOne: vi.fn().mockResolvedValue(null) } };
      const response = await request(createApp(database))
        .post("/api/auth/login")
        .send({ username: "noexiste", password: "wrongpass" });

      expect(response.status).toBe(401);
      expect(response.body.status).toBe("error");
    });
  });

  describe("GET /api/auth/me", () => {
    it("devuelve 401 sin token", async () => {
      const response = await request(createApp({ users: {} })).get("/api/auth/me");
      expect(response.status).toBe(401);
      expect(response.body.status).toBe("error");
    });

    it("devuelve user con token valido", async () => {
      const token = jwt.sign({ sub: "id-1", role: "tutor", username: "tutor1" }, process.env.JWT_SECRET, { expiresIn: "1h" });
      const response = await request(createApp({ users: {} }))
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe("ok");
      expect(response.body.user).toMatchObject({ id: "id-1", role: "tutor", username: "tutor1" });
    });
  });
});

describe("requireRole middleware", () => {
  it("devuelve 403 si el rol no esta permitido", () => {
    const req = { user: { role: "nino" } };
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    const next = vi.fn();

    requireRole("tutor")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ status: "error", message: "No autorizado" });
    expect(next).not.toHaveBeenCalled();
  });
});
