import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

describe("portada DiaKids", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    localStorage.clear();
  });

  it("muestra que la API y MongoDB responden", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "ok", db: "up" }),
    });

    render(<App />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "La API responde y MongoDB también",
    );
    expect(fetch).toHaveBeenCalledWith("/api/health");
  });

  it("distingue cuando la API responde pero MongoDB no está disponible", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ status: "error", db: "down" }),
    });

    render(<App />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "La API responde, pero MongoDB no está disponible",
    );
  });

  it("muestra un mensaje cuando la API no responde", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "No se ha podido consultar la API",
      );
    });
  });
});

describe("auth flow", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    localStorage.clear();
  });

  it("permite registrarse y muestra mensaje luego de ir a login", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "ok", db: "up" }) })
      .mockResolvedValueOnce({ ok: true, status: 201, json: async () => ({ status: "ok", user: { id: "1", role: "nino", username: "nino1", displayName: "Pepe" } }) });

    render(<App />);
    await screen.findByRole("status");

    await user.click(screen.getByRole("button", { name: /registrarse/i }));
    await user.type(screen.getByLabelText(/cómo prefiere que le llamemos/i), "Pepe");
    await user.type(screen.getByLabelText(/usuario/i), "nino1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(await screen.findByText(/registro completado/i)).toBeInTheDocument();
  });

  it("permite iniciar sesion y cerrar sesion", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "ok", db: "up" }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ status: "ok", token: "tok123", user: { id: "1", role: "tutor", username: "tutor1", displayName: "Ana" } }),
      })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "ok", profiles: [] }) });

    render(<App />);
    await screen.findByRole("status");

    await user.click(screen.getByRole("button", { name: /iniciar sesión/i }));
    await user.type(screen.getByLabelText(/usuario/i), "tutor1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^entrar$/i }));

    expect(await screen.findByText(/hola, ana/i)).toBeInTheDocument();
    expect(screen.getByText(/rol: tutor/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /cerrar sesión/i }));
    expect(await screen.findByRole("button", { name: /iniciar sesión/i })).toBeInTheDocument();
  });

  it("vuelve al inicio de sesión cuando la sesión caduca", async () => {
    localStorage.setItem("diakids_token", "tok123");
    fetch
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "ok", db: "up" }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ status: "ok", user: { id: "1", role: "tutor", username: "tutor1", displayName: "Ana" } }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ status: "error", message: "No autenticado" }),
      });

    render(<App />);

    expect(await screen.findByText(/tu sesión ha caducado/i)).toBeInTheDocument();
    expect(localStorage.getItem("diakids_token")).toBeNull();
    expect(await screen.findByRole("button", { name: /^entrar$/i })).toBeInTheDocument();
  });
});
