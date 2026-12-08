import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

describe("portada DiaKids", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("muestra que la API y MongoDB responden", async () => {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "ok", db: "up" }),
    });

    render(<App />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "La API responde y MongoDB también.",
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
      "La API responde, pero MongoDB no está disponible.",
    );
  });

  it("muestra un mensaje cuando la API no responde", async () => {
    fetch.mockRejectedValue(new TypeError("Failed to fetch"));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "No se ha podido consultar la API.",
      );
    });
  });

  it("muestra el estado de API no disponible ante un 500", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ status: "error", db: "down" }),
    });

    render(<App />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "No se ha podido consultar la API.",
    );
  });

  it("no interpreta una respuesta 503 con un cuerpo inesperado como caída de MongoDB", async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => ({ status: "ok", db: "down" }),
    });

    render(<App />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "No se ha podido consultar la API.",
    );
  });
});
