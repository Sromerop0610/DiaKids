import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProfilesPanel from "./ProfilesPanel.jsx";

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

const linkedProfile = {
  id: "profile-1",
  nickname: "Lucía",
  linked: true,
  createdAt: "2026-12-11T10:00:00.000Z",
  updatedAt: "2026-12-11T10:00:00.000Z",
};

const savedGlucoseRecord = {
  id: "record-1",
  childProfileId: "profile-1",
  createdBy: "user-1",
  value: 120,
  unit: "mg/dL",
  measuredAt: "2026-12-14T09:45:00.000Z",
  createdAt: "2026-12-14T09:46:00.000Z",
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  localStorage.clear();
});

describe("panel del tutor", () => {
  it("muestra el estado vacío y crea un perfil con su código", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profiles: [] }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "ok",
            profile: {
              id: "profile-1",
              nickname: "Lucía",
              linked: false,
              createdAt: "2026-12-11T10:00:00.000Z",
              updatedAt: "2026-12-11T10:00:00.000Z",
            },
            invitation: {
              code: "ABCD2345",
              expiresAt: "2026-12-11T10:15:00.000Z",
            },
          },
          201,
        ),
      );

    render(<ProfilesPanel user={{ role: "tutor" }} />);

    expect(
      await screen.findByText(/todavía no hay perfiles vinculados/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/apodo del perfil/i), "Lucía");
    await user.click(screen.getByRole("button", { name: /crear perfil/i }));

    expect(await screen.findByText("ABCD2345")).toBeInTheDocument();
    expect(
      screen.getByText(/no se volverá a mostrar/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/caduca a las/i)).toBeInTheDocument();

    const [url, options] = fetch.mock.calls[1];

    expect(url).toBe("/api/profiles/children");
    expect(JSON.parse(options.body)).toEqual({ nickname: "Lucía" });
  });

  it("lista los perfiles vinculados", async () => {
    fetch.mockResolvedValueOnce(
      jsonResponse({ status: "ok", profiles: [linkedProfile] }),
    );

    render(<ProfilesPanel user={{ role: "tutor" }} />);

    expect((await screen.findAllByText("Lucía")).length).toBeGreaterThan(0);
    expect(screen.getByText("Vinculado")).toBeInTheDocument();
  });

  it("muestra un error recuperable si falla la carga", async () => {
    const user = userEvent.setup();
    fetch
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profiles: [linkedProfile] }),
      );

    render(<ProfilesPanel user={{ role: "tutor" }} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido conectar con la API",
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect((await screen.findAllByText("Lucía")).length).toBeGreaterThan(0);
  });

  it("muestra el error del servidor al crear un perfil", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(jsonResponse({ status: "ok", profiles: [] }))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "INVALID_CHILD_PROFILE",
            message: "El apodo del perfil no es válido",
          },
          400,
        ),
      );

    render(<ProfilesPanel user={{ role: "tutor" }} />);

    await screen.findByText(/todavía no hay perfiles vinculados/i);
    await user.type(screen.getByLabelText(/apodo del perfil/i), "Lucía");
    await user.click(screen.getByRole("button", { name: /crear perfil/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El apodo del perfil no es válido",
    );
    expect(screen.getByLabelText(/apodo del perfil/i)).toHaveValue("Lucía");
    expect(screen.queryByText("ABCD2345")).not.toBeInTheDocument();
  });

  it("registra una lectura en el perfil vinculado desde el panel del tutor", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profiles: [linkedProfile] }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", record: savedGlucoseRecord }, 201),
      );

    render(<ProfilesPanel user={{ role: "tutor" }} />);

    await screen.findAllByText("Lucía");
    await user.type(screen.getByLabelText(/^valor$/i), "120");
    fireEvent.change(screen.getByLabelText(/fecha y hora/i), {
      target: { value: "2026-12-14T09:45" },
    });
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(
      await screen.findByText("Lectura de 120 mg/dL guardada correctamente."),
    ).toBeInTheDocument();

    const [url, options] = fetch.mock.calls[1];

    expect(url).toBe("/api/glucose");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      childProfileId: "profile-1",
      value: 120,
      unit: "mg/dL",
      measuredAt: new Date("2026-12-14T09:45").toISOString(),
    });
  });

  it("muestra el error del servidor al guardar una lectura", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profiles: [linkedProfile] }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "INVALID_GLUCOSE_RECORD",
            message: "value debe ser un número positivo.",
          },
          400,
        ),
      );

    render(<ProfilesPanel user={{ role: "tutor" }} />);

    await screen.findAllByText("Lucía");
    await user.type(screen.getByLabelText(/^valor$/i), "120");
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "value debe ser un número positivo.",
    );
    expect(
      screen.queryByText(/guardada correctamente/i),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^valor$/i)).toHaveValue(120);
  });
});

describe("panel del niño o la niña", () => {
  it("muestra el formulario y vincula el perfil con el código", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "PROFILE_NOT_FOUND",
            message: "Perfil no encontrado",
          },
          404,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      );

    render(<ProfilesPanel user={{ role: "nino" }} />);

    const codeInput = await screen.findByLabelText(/código de vinculación/i);

    await user.type(codeInput, "abcd-2345");
    await user.click(
      screen.getByRole("button", { name: /vincular perfil/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /hola, lucía/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/código de vinculación/i),
    ).not.toBeInTheDocument();

    const [url, options] = fetch.mock.calls[1];

    expect(url).toBe("/api/profiles/link");
    expect(JSON.parse(options.body)).toEqual({ code: "abcd-2345" });
  });

  it("muestra el perfil propio cuando ya está vinculado", async () => {
    fetch.mockResolvedValueOnce(
      jsonResponse({ status: "ok", profile: linkedProfile }),
    );

    render(<ProfilesPanel user={{ role: "nino" }} />);

    expect(
      await screen.findByRole("heading", { name: /hola, lucía/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Vinculado")).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/código de vinculación/i),
    ).not.toBeInTheDocument();
  });

  it("recupera el perfil existente cuando el servidor responde 409", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "PROFILE_NOT_FOUND",
            message: "Perfil no encontrado",
          },
          404,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "CHILD_ALREADY_HAS_PROFILE",
            message: "La cuenta infantil ya tiene un perfil",
          },
          409,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      );

    render(<ProfilesPanel user={{ role: "nino" }} />);

    const codeInput = await screen.findByLabelText(/código de vinculación/i);

    await user.type(codeInput, "ABCD2345");
    await user.click(
      screen.getByRole("button", { name: /vincular perfil/i }),
    );

    expect(
      await screen.findByRole("heading", { name: /hola, lucía/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/la cuenta infantil ya tiene un perfil/i),
    ).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("muestra el error del código y conserva lo escrito", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "PROFILE_NOT_FOUND",
            message: "Perfil no encontrado",
          },
          404,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "INVALID_LINK_CODE",
            message: "Código de vinculación inválido o caducado",
          },
          400,
        ),
      );

    render(<ProfilesPanel user={{ role: "nino" }} />);

    const codeInput = await screen.findByLabelText(/código de vinculación/i);

    await user.type(codeInput, "ABCD2345");
    await user.click(
      screen.getByRole("button", { name: /vincular perfil/i }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Código de vinculación inválido o caducado",
    );
    expect(codeInput).toHaveValue("ABCD2345");
  });

  it("no muestra el formulario de glucosa si aún no tiene perfil", async () => {
    fetch.mockResolvedValueOnce(
      jsonResponse(
        {
          status: "error",
          code: "PROFILE_NOT_FOUND",
          message: "Perfil no encontrado",
        },
        404,
      ),
    );

    render(<ProfilesPanel user={{ role: "nino" }} />);

    expect(
      await screen.findByLabelText(/código de vinculación/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: /registrar una lectura de glucosa/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("registra una lectura desde el panel del menor sin enviar childProfileId", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", record: savedGlucoseRecord }, 201),
      );

    render(<ProfilesPanel user={{ role: "nino" }} />);

    expect(
      await screen.findByRole("heading", { name: /hola, lucía/i }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^valor$/i), "120");
    fireEvent.change(screen.getByLabelText(/fecha y hora/i), {
      target: { value: "2026-12-14T09:45" },
    });
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(
      await screen.findByText("Lectura de 120 mg/dL guardada correctamente."),
    ).toBeInTheDocument();

    const body = JSON.parse(fetch.mock.calls[1][1].body);

    expect(fetch.mock.calls[1][0]).toBe("/api/glucose");
    expect(body).toEqual({
      value: 120,
      unit: "mg/dL",
      measuredAt: new Date("2026-12-14T09:45").toISOString(),
    });
    expect(body).not.toHaveProperty("childProfileId");
  });

  it("muestra el error del servidor al guardar una lectura del menor", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "error",
            code: "PROFILE_NOT_FOUND",
            message: "Perfil no encontrado",
          },
          404,
        ),
      );

    render(<ProfilesPanel user={{ role: "nino" }} />);

    expect(
      await screen.findByRole("heading", { name: /hola, lucía/i }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^valor$/i), "120");
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El perfil no está disponible o no tienes permiso para registrar lecturas en él.",
    );
    expect(
      screen.queryByText(/guardada correctamente/i),
    ).not.toBeInTheDocument();
  });
});

describe("rol desconocido", () => {
  it("muestra un aviso y una salida en lugar de una pantalla vacía", async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();

    render(<ProfilesPanel user={{ role: "admin" }} onLogout={onLogout} />);

    const notice = screen.getByRole("region", {
      name: /no podemos mostrar tus perfiles/i,
    });

    expect(notice).toHaveTextContent("admin");
    expect(fetch).not.toHaveBeenCalled();

    await user.click(
      within(notice).getByRole("button", { name: "Cerrar sesión y salir" }),
    );

    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it("avisa cuando la cuenta no trae rol y no inventa una salida", () => {
    render(<ProfilesPanel user={{}} />);

    expect(
      screen.getByRole("heading", {
        name: /no podemos mostrar tus perfiles/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/no tiene un rol reconocible/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /cerrar sesión/i }),
    ).not.toBeInTheDocument();
  });

  it("trata el rol como texto y no como HTML", () => {
    render(<ProfilesPanel user={{ role: "<b>admin</b>" }} />);

    expect(screen.getByText("<b>admin</b>")).toBeInTheDocument();
    expect(document.querySelector(".role-code b")).toBeNull();
  });
});

