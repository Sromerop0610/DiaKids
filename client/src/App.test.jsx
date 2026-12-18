import { render, screen, waitFor, within } from "@testing-library/react";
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

describe("accesibilidad de la navegación", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    localStorage.clear();
  });

  it("avisa y permite salir cuando el rol no se reconoce", async () => {
    const user = userEvent.setup();
    localStorage.setItem("diakids_token", "tok123");
    fetch
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: "ok", db: "up" }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          status: "ok",
          user: { id: "1", role: "admin", username: "root", displayName: "Root" },
        }),
      });

    render(<App />);

    const notice = await screen.findByRole("region", {
      name: /no podemos mostrar tus perfiles/i,
    });

    expect(notice).toHaveTextContent("admin");
    expect(screen.getByText(/rol: no reconocido/i)).toBeInTheDocument();

    await user.click(
      within(notice).getByRole("button", { name: "Cerrar sesión y salir" }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /tu cuidado, paso a paso/i,
      }),
    ).toBeInTheDocument();
    expect(localStorage.getItem("diakids_token")).toBeNull();
  });

  it("mueve el foco al encabezado de la vista y actualiza el título", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "ok", db: "up" }),
    });

    render(<App />);
    await screen.findByRole("status");

    await user.click(screen.getByRole("button", { name: /iniciar sesión/i }));

    const loginHeading = await screen.findByRole("heading", {
      level: 1,
      name: /^iniciar sesión$/i,
    });

    await waitFor(() => expect(loginHeading).toHaveFocus());
    expect(document.title).toBe("Iniciar sesión · DiaKids");

    await user.click(screen.getByRole("button", { name: /volver/i }));

    const homeHeading = await screen.findByRole("heading", {
      level: 1,
      name: /tu cuidado, paso a paso/i,
    });

    await waitFor(() => expect(homeHeading).toHaveFocus());
    expect(document.title).toBe("DiaKids · Tu espacio de cuidado");
  });

  it("mantiene un solo h1 en cada vista", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: "ok", db: "up" }),
    });

    render(<App />);
    await screen.findByRole("status");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: /iniciar sesión/i }));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: /volver/i }));
    await user.click(screen.getByRole("button", { name: /registrarse/i }));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("anuncia la carga de la sesión con encabezado y estado", () => {
    localStorage.setItem("diakids_token", "tok123");
    fetch.mockReturnValue(new Promise(() => {}));

    render(<App />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /cargando tu sesión/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      /comprobando la conexión y tu sesión/i,
    );
  });
});
