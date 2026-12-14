import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LoginForm from "./LoginForm.jsx";

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

const loggedUser = {
  id: "1",
  role: "nino",
  username: "nino1",
  displayName: "Pepe",
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  localStorage.clear();
});

describe("LoginForm", () => {
  it("muestra errores junto a los campos vacíos y enfoca el primero", async () => {
    const user = userEvent.setup();

    render(<LoginForm onBack={vi.fn()} onLoggedIn={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /^entrar$/i }));

    expect(screen.getByText("Escribe tu usuario.")).toBeInTheDocument();
    expect(screen.getByText("Escribe tu contraseña.")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();

    const usernameInput = screen.getByLabelText(/usuario/i);

    await waitFor(() => expect(usernameInput).toHaveFocus());
    expect(usernameInput).toHaveAttribute("aria-invalid", "true");
    expect(usernameInput).toHaveAttribute(
      "aria-describedby",
      "login-username-error",
    );
  });

  it("valida las longitudes mínimas antes de llamar a la API", async () => {
    const user = userEvent.setup();

    render(<LoginForm onBack={vi.fn()} onLoggedIn={vi.fn()} />);

    await user.type(screen.getByLabelText(/usuario/i), "ab");
    await user.type(screen.getByLabelText(/contraseña/i), "12345");
    await user.click(screen.getByRole("button", { name: /^entrar$/i }));

    expect(
      screen.getByText(/al menos 3 caracteres/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/al menos 6 caracteres/i),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/usuario/i)).toHaveFocus();
  });

  it("informa de credenciales incorrectas sin guardar sesión", async () => {
    const user = userEvent.setup();
    const onLoggedIn = vi.fn();

    fetch.mockResolvedValue(
      jsonResponse({ status: "error", message: "Credenciales inválidas" }, 401),
    );

    render(<LoginForm onBack={vi.fn()} onLoggedIn={onLoggedIn} />);

    await user.type(screen.getByLabelText(/usuario/i), "nino1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^entrar$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Usuario o contraseña incorrectos.",
    );
    expect(screen.getByLabelText(/usuario/i)).toHaveValue("nino1");
    expect(screen.getByLabelText(/contraseña/i)).toHaveValue("secret1");
    expect(localStorage.getItem("diakids_token")).toBeNull();
    expect(onLoggedIn).not.toHaveBeenCalled();
  });

  it("permite reintentar cuando la API no responde", async () => {
    const user = userEvent.setup();
    const onLoggedIn = vi.fn();

    fetch
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(
        jsonResponse({
          status: "ok",
          token: "tok123",
          user: loggedUser,
        }),
      );

    render(<LoginForm onBack={vi.fn()} onLoggedIn={onLoggedIn} />);

    await user.type(screen.getByLabelText(/usuario/i), "nino1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^entrar$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido conectar con la API",
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    await waitFor(() =>
      expect(onLoggedIn).toHaveBeenCalledWith(loggedUser),
    );
    expect(localStorage.getItem("diakids_token")).toBe("tok123");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("muestra el mensaje del servidor ante un error no recuperable", async () => {
    const user = userEvent.setup();

    fetch.mockResolvedValue(
      jsonResponse(
        { status: "error", message: "No se pudo iniciar sesión" },
        400,
      ),
    );

    render(<LoginForm onBack={vi.fn()} onLoggedIn={vi.fn()} />);

    await user.type(screen.getByLabelText(/usuario/i), "nino1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^entrar$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo iniciar sesión",
    );
    expect(
      screen.queryByRole("button", { name: /reintentar/i }),
    ).not.toBeInTheDocument();
  });

  it("permite reintentar cuando el servidor falla", async () => {
    const user = userEvent.setup();
    const onLoggedIn = vi.fn();

    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "error", message: "Error interno" }, 500),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          status: "ok",
          token: "tok123",
          user: loggedUser,
        }),
      );

    render(<LoginForm onBack={vi.fn()} onLoggedIn={onLoggedIn} />);

    await user.type(screen.getByLabelText(/usuario/i), "nino1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^entrar$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido completar la operación. Inténtalo de nuevo.",
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    await waitFor(() => expect(onLoggedIn).toHaveBeenCalledWith(loggedUser));
    expect(localStorage.getItem("diakids_token")).toBe("tok123");
  });
});
