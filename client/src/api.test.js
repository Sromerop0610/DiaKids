import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "./api.js";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  localStorage.clear();
});

describe("apiFetch", () => {
  it("adjunta estado y código a los errores del servidor", async () => {
    localStorage.setItem("diakids_token", "tok-123");
    fetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        message: "Código de vinculación inválido o caducado",
        code: "INVALID_LINK_CODE",
      }),
    });

    await expect(apiFetch("/api/profiles/link")).rejects.toMatchObject({
      message: "Código de vinculación inválido o caducado",
      status: 400,
      code: "INVALID_LINK_CODE",
    });

    expect(fetch).toHaveBeenCalledWith(
      "/api/profiles/link",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer tok-123",
        }),
      }),
    );
  });

  it("convierte un fallo de red en un mensaje comprensible", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(apiFetch("/api/health")).rejects.toMatchObject({
      message: "No se ha podido conectar con la API",
      status: 0,
    });
  });

  it("describe un error 5xx con un mensaje comprensible", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ message: "Error interno" }),
    });

    await expect(
      apiFetch("/api/auth/login", { method: "POST" }),
    ).rejects.toMatchObject({
      message: "No se ha podido completar la operación. Inténtalo de nuevo.",
      status: 500,
    });
  });

  it("notifica y elimina el token cuando una petición autenticada devuelve 401", async () => {
    localStorage.setItem("diakids_token", "tok-123");
    const listener = vi.fn();
    window.addEventListener("diakids:unauthorized", listener);
    fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "No autenticado" }),
    });

    try {
      await expect(apiFetch("/api/profiles/me")).rejects.toMatchObject({
        status: 401,
      });
    } finally {
      window.removeEventListener("diakids:unauthorized", listener);
    }

    expect(listener).toHaveBeenCalledOnce();
    expect(localStorage.getItem("diakids_token")).toBeNull();
  });

  it("no notifica un 401 cuando la petición no llevaba token", async () => {
    const listener = vi.fn();
    window.addEventListener("diakids:unauthorized", listener);
    fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ message: "Credenciales inválidas" }),
    });

    try {
      await expect(
        apiFetch("/api/auth/login", { method: "POST" }),
      ).rejects.toMatchObject({ status: 401 });
    } finally {
      window.removeEventListener("diakids:unauthorized", listener);
    }

    expect(listener).not.toHaveBeenCalled();
  });
});
