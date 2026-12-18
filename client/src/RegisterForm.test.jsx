import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import RegisterForm from "./RegisterForm.jsx";

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

const registerSuccess = jsonResponse(
  {
    status: "ok",
    user: { id: "1", role: "tutor", username: "ana1", displayName: "Ana" },
  },
  201,
);

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  localStorage.clear();
});

describe("RegisterForm", () => {
  it("muestra un error por campo obligatorio y enfoca el primero", async () => {
    const user = userEvent.setup();

    render(<RegisterForm onBack={vi.fn()} onRegistered={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(screen.getByText("Escribe tu usuario.")).toBeInTheDocument();
    expect(
      screen.getByText("Escribe cómo quieres que te llamemos."),
    ).toBeInTheDocument();
    expect(screen.getByText("Escribe tu contraseña.")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();

    const usernameInput = screen.getByLabelText(/usuario/i);

    await waitFor(() => expect(usernameInput).toHaveFocus());
    expect(usernameInput).toHaveAttribute("aria-invalid", "true");
    expect(usernameInput).toHaveAttribute(
      "aria-describedby",
      "register-username-error",
    );
  });

  it("valida las longitudes mínimas antes de llamar a la API", async () => {
    const user = userEvent.setup();

    render(<RegisterForm onBack={vi.fn()} onRegistered={vi.fn()} />);

    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Pepe",
    );
    await user.type(screen.getByLabelText(/usuario/i), "ab");
    await user.type(screen.getByLabelText(/contraseña/i), "12345");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(screen.getByText(/al menos 3 caracteres/i)).toBeInTheDocument();
    expect(screen.getByText(/al menos 6 caracteres/i)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/usuario/i)).toHaveFocus();
  });

  it("pide el correo solo al tutor y lo oculta al volver a niño", async () => {
    const user = userEvent.setup();

    render(<RegisterForm onBack={vi.fn()} onRegistered={vi.fn()} />);

    expect(
      screen.queryByLabelText(/correo electrónico/i),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Tutor/a" }));

    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Niño/a" }));

    expect(
      screen.queryByLabelText(/correo electrónico/i),
    ).not.toBeInTheDocument();
  });

  it("exige un correo válido al tutor y enfoca el campo", async () => {
    const user = userEvent.setup();

    render(<RegisterForm onBack={vi.fn()} onRegistered={vi.fn()} />);

    await user.click(screen.getByRole("radio", { name: "Tutor/a" }));
    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Ana",
    );
    await user.type(screen.getByLabelText(/usuario/i), "ana1");
    await user.type(screen.getByLabelText(/correo electrónico/i), "ana@");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(
      screen.getByText("El correo no tiene un formato válido."),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByLabelText(/correo electrónico/i)).toHaveFocus(),
    );
  });

  it("muestra junto al campo el error del servidor y conserva los valores", async () => {
    const user = userEvent.setup();
    const onRegistered = vi.fn();

    fetch.mockResolvedValue(
      jsonResponse(
        { status: "error", message: "El nombre de usuario ya está en uso" },
        400,
      ),
    );

    render(<RegisterForm onBack={vi.fn()} onRegistered={onRegistered} />);

    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Pepe",
    );
    await user.type(screen.getByLabelText(/usuario/i), "nino1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(
      await screen.findByText("El nombre de usuario ya está en uso"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/usuario/i)).toHaveValue("nino1");
    expect(screen.getByLabelText(/contraseña/i)).toHaveValue("secret1");
    expect(onRegistered).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByLabelText(/usuario/i)).toHaveFocus());
  });

  it("muestra un aviso cuando el servidor falla sin campo asociado", async () => {
    const user = userEvent.setup();

    fetch.mockResolvedValue(
      jsonResponse({ status: "error", message: "Rol inválido" }, 400),
    );

    render(<RegisterForm onBack={vi.fn()} onRegistered={vi.fn()} />);

    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Pepe",
    );
    await user.type(screen.getByLabelText(/usuario/i), "nino1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Rol inválido");
    expect(
      screen.queryByRole("button", { name: /reintentar/i }),
    ).not.toBeInTheDocument();
  });

  it("permite reintentar cuando el servidor falla", async () => {
    const user = userEvent.setup();
    const onRegistered = vi.fn();

    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "error", message: "Error interno" }, 500),
      )
      .mockResolvedValueOnce(registerSuccess);

    render(<RegisterForm onBack={vi.fn()} onRegistered={onRegistered} />);

    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Ana",
    );
    await user.type(screen.getByLabelText(/usuario/i), "ana1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido completar la operación. Inténtalo de nuevo.",
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    await waitFor(() =>
      expect(onRegistered).toHaveBeenCalledWith(
        "Registro completado. Ya puedes iniciar sesión.",
      ),
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("permite reintentar cuando la API no responde", async () => {    const user = userEvent.setup();
    const onRegistered = vi.fn();

    fetch
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(registerSuccess);

    render(<RegisterForm onBack={vi.fn()} onRegistered={onRegistered} />);

    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Ana",
    );
    await user.type(screen.getByLabelText(/usuario/i), "ana1");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido conectar con la API",
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    await waitFor(() =>
      expect(onRegistered).toHaveBeenCalledWith(
        "Registro completado. Ya puedes iniciar sesión.",
      ),
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("registra a un niño sin correo en el cuerpo de la petición", async () => {
    const user = userEvent.setup();
    const onRegistered = vi.fn();

    fetch.mockResolvedValue(registerSuccess);

    render(<RegisterForm onBack={vi.fn()} onRegistered={onRegistered} />);

    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Pepe",
    );
    await user.type(screen.getByLabelText(/usuario/i), " nino1 ");
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    await waitFor(() => expect(onRegistered).toHaveBeenCalled());

    const [, options] = fetch.mock.calls[0];

    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      role: "nino",
      username: "nino1",
      displayName: "Pepe",
      password: "secret1",
    });
  });

  it("registra a un tutor con el correo normalizado", async () => {
    const user = userEvent.setup();
    const onRegistered = vi.fn();

    fetch.mockResolvedValue(registerSuccess);

    render(<RegisterForm onBack={vi.fn()} onRegistered={onRegistered} />);

    await user.click(screen.getByRole("radio", { name: "Tutor/a" }));
    await user.type(
      screen.getByLabelText(/cómo prefiere que le llamemos/i),
      "Ana",
    );
    await user.type(screen.getByLabelText(/usuario/i), "ana1");
    await user.type(
      screen.getByLabelText(/correo electrónico/i),
      "Ana@Example.com",
    );
    await user.type(screen.getByLabelText(/contraseña/i), "secret1");
    await user.click(screen.getByRole("button", { name: /^registrarse$/i }));

    await waitFor(() => expect(onRegistered).toHaveBeenCalled());

    const [, options] = fetch.mock.calls[0];

    expect(JSON.parse(options.body)).toEqual({
      role: "tutor",
      username: "ana1",
      displayName: "Ana",
      email: "ana@example.com",
      password: "secret1",
    });
  });

  it("muestra y oculta la contraseña sin cambiar su valor", async () => {
    const user = userEvent.setup();

    render(<RegisterForm onBack={vi.fn()} onRegistered={vi.fn()} />);

    const passwordInput = screen.getByLabelText(/contraseña/i);

    await user.type(passwordInput, "secret1");
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggle = screen.getByRole("button", {
      name: /mostrar los caracteres/i,
    });

    await user.click(toggle);

    expect(passwordInput).toHaveAttribute("type", "text");
    expect(passwordInput).toHaveValue("secret1");
    expect(
      screen.getByRole("button", { name: /ocultar los caracteres/i }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(
      screen.getByRole("button", { name: /ocultar los caracteres/i }),
    );

    expect(passwordInput).toHaveAttribute("type", "password");
  });
});
