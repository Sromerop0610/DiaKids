import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";

describe("GET /api/health", () => {
  it("devuelve 200 cuando MongoDB responde al ping", async () => {
    const database = { ping: vi.fn().mockResolvedValue(undefined) };

    const response = await request(createApp(database)).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", db: "up" });
    expect(database.ping).toHaveBeenCalledOnce();
  });

  it("devuelve 503 cuando MongoDB no responde", async () => {
    const database = { ping: vi.fn().mockRejectedValue(new Error("sin conexión")) };

    const response = await request(createApp(database)).get("/api/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: "error", db: "down" });
  });

  it("devuelve 404 en JSON para una ruta que no existe", async () => {
    const response = await request(createApp({ ping: vi.fn() })).get("/api/no-existe");

    expect(response.status).toBe(404);
    expect(response.body.status).toBe("error");
  });
});
