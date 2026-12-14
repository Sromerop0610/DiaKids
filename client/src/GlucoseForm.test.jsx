import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import GlucoseForm from "./GlucoseForm.jsx";

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

const savedRecord = {
  id: "record-1",
  childProfileId: "profile-1",
  createdBy: "user-1",
  value: 120,
  unit: "mg/dL",
  measuredAt: "2026-12-14T09:45:00.000Z",
  createdAt: "2026-12-14T09:46:00.000Z",
};

const linkedProfiles = [
  { id: "profile-1", nickname: "Lucía" },
  { id: "profile-2", nickname: "Mateo" },
];

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  localStorage.clear();
});

describe("formulario de glucosa del menor", () => {
  it("envía el valor, la unidad y la fecha sin childProfileId", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValue(jsonResponse({ status: "ok", record: savedRecord }, 201));

    render(<GlucoseForm />);

    expect(screen.queryByLabelText(/^perfil$/i)).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/^valor$/i), "120");
    fireEvent.change(screen.getByLabelText(/fecha y hora/i), {
      target: { value: "2026-12-14T09:45" },
    });
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(
      await screen.findByText("Lectura de 120 mg/dL guardada correctamente."),
    ).toBeInTheDocument();

    const [url, options] = fetch.mock.calls[0];

    expect(url).toBe("/api/glucose");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      value: 120,
      unit: "mg/dL",
      measuredAt: new Date("2026-12-14T09:45").toISOString(),
    });
    expect(JSON.parse(options.body)).not.toHaveProperty("childProfileId");
  });

  it("limpia el valor y la fecha después de guardar", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValue(jsonResponse({ status: "ok", record: savedRecord }, 201));

    render(<GlucoseForm />);

    await user.type(screen.getByLabelText(/^valor$/i), "120");
    fireEvent.change(screen.getByLabelText(/fecha y hora/i), {
      target: { value: "2026-12-14T09:45" },
    });
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(
      await screen.findByText(/guardada correctamente/i),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^valor$/i)).toHaveValue(null);
    expect(screen.getByLabelText(/fecha y hora/i)).not.toHaveValue(
      "2026-12-14T09:45",
    );
  });
});

describe("formulario de glucosa del tutor", () => {
  it("envía el perfil elegido y la unidad seleccionada", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValue(jsonResponse({ status: "ok", record: savedRecord }, 201));

    render(<GlucoseForm profiles={linkedProfiles} />);

    const profileSelect = screen.getByLabelText(/^perfil$/i);

    expect(profileSelect).toHaveValue("profile-1");

    await user.selectOptions(profileSelect, "profile-2");
    await user.type(screen.getByLabelText(/^valor$/i), "6.7");
    await user.selectOptions(screen.getByLabelText(/^unidad$/i), "mmol/L");
    fireEvent.change(screen.getByLabelText(/fecha y hora/i), {
      target: { value: "2026-12-14T09:45" },
    });
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(
      await screen.findByText(/guardada correctamente/i),
    ).toBeInTheDocument();

    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      childProfileId: "profile-2",
      value: 6.7,
      unit: "mmol/L",
      measuredAt: new Date("2026-12-14T09:45").toISOString(),
    });
  });
});

describe("validación del formulario de glucosa", () => {
  it("rechaza un valor vacío, no positivo o una fecha vacía sin llamar a la API", async () => {
    const user = userEvent.setup();

    render(<GlucoseForm />);

    const submit = screen.getByRole("button", { name: /guardar lectura/i });

    await user.click(submit);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Escribe el valor de la glucosa.",
    );

    fireEvent.change(screen.getByLabelText(/^valor$/i), {
      target: { value: "0" },
    });
    await user.click(submit);
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "El valor debe ser un número mayor que cero.",
      ),
    );

    fireEvent.change(screen.getByLabelText(/^valor$/i), {
      target: { value: "120" },
    });
    fireEvent.change(screen.getByLabelText(/fecha y hora/i), {
      target: { value: "" },
    });
    await user.click(submit);
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Indica la fecha y la hora de la lectura.",
      ),
    );

    expect(fetch).not.toHaveBeenCalled();
  });

  it("muestra un mensaje comprensible si el perfil no está disponible", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValue(
      jsonResponse(
        {
          status: "error",
          code: "PROFILE_NOT_FOUND",
          message: "Perfil no encontrado",
        },
        404,
      ),
    );

    render(<GlucoseForm />);

    await user.type(screen.getByLabelText(/^valor$/i), "120");
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El perfil no está disponible o no tienes permiso para registrar lecturas en él.",
    );
    expect(screen.getByLabelText(/^valor$/i)).toHaveValue(120);
  });

  it("muestra el mensaje de validación del servidor", async () => {
    const user = userEvent.setup();
    fetch.mockResolvedValue(
      jsonResponse(
        {
          status: "error",
          code: "INVALID_GLUCOSE_RECORD",
          message: "value debe ser un número positivo.",
        },
        400,
      ),
    );

    render(<GlucoseForm />);

    await user.type(screen.getByLabelText(/^valor$/i), "120");
    await user.click(screen.getByRole("button", { name: /guardar lectura/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "value debe ser un número positivo.",
    );
  });

  it("deshabilita el botón y evita envíos duplicados mientras guarda", async () => {
    const user = userEvent.setup();
    let resolveRequest;

    fetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    render(<GlucoseForm />);

    await user.type(screen.getByLabelText(/^valor$/i), "120");

    const submit = screen.getByRole("button", { name: /guardar lectura/i });

    await user.click(submit);

    expect(submit).toBeDisabled();
    expect(submit).toHaveTextContent("Guardando…");
    expect(fetch).toHaveBeenCalledTimes(1);

    resolveRequest(jsonResponse({ status: "ok", record: savedRecord }, 201));

    expect(
      await screen.findByText(/guardada correctamente/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /guardar lectura/i })).toBeEnabled();
  });
});
