import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MealsPanel from "./MealsPanel.jsx";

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
};

const apple = {
  id: "food-apple",
  slug: "manzana",
  name: "Manzana",
  category: "fruta",
  portionLabel: "1 manzana mediana (150 g)",
  carbsPerPortion: 15,
};

const milk = {
  id: "food-milk",
  slug: "leche-entera-vaso",
  name: "Leche entera",
  category: "desayuno",
  portionLabel: "1 vaso (200 ml)",
  carbsPerPortion: 10,
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
  localStorage.clear();
  localStorage.setItem("diakids_token", "tok-123");
});

describe("panel de comidas del niño o la niña", () => {
  it("permite añadir, ajustar, quitar y confirmar una comida", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", foods: [milk, apple] }),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "ok",
            meal: {
              id: "meal-1",
              totalCarbs: 22.5,
              items: [],
            },
          },
          201,
        ),
      );

    render(<MealsPanel />);

    expect(
      await screen.findByRole("heading", { level: 2, name: /registrar una comida/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText("Manzana")).toBeInTheDocument();
    expect(screen.getByText("1 vaso (200 ml)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /añadir manzana/i }));
    expect(
      screen.getByRole("button", { name: /manzana añadido/i }),
    ).toBeDisabled();

    const summary = screen.getByRole("form", { name: /resumen/i });
    const portionInput = within(summary).getByLabelText(/^porciones de manzana$/i);
    expect(portionInput).toHaveValue("1");

    await user.click(
      within(summary).getByRole("button", {
        name: /añadir 0,25 porciones de manzana/i,
      }),
    );
    expect(portionInput).toHaveValue("1,25");

    await user.clear(portionInput);
    await user.type(portionInput, "1,5");

    expect(
      within(summary).getByText("22,5 g de hidratos", {
        selector: "p.meal-selected-item__carbs",
      }),
    ).toBeInTheDocument();
    expect(within(summary).getByText(/total:/i)).toHaveTextContent(
      "Total: 22,5 g de hidratos",
    );

    await user.click(
      screen.getByRole("button", { name: /añadir leche entera/i }),
    );
    expect(within(summary).getByText("10 g de hidratos")).toBeInTheDocument();
    expect(within(summary).getByText(/total:/i)).toHaveTextContent(
      "Total: 32,5 g de hidratos",
    );

    await user.click(
      within(summary).getByRole("button", { name: /quitar leche entera/i }),
    );
    expect(
      within(summary).queryByLabelText(/^porciones de leche entera$/i),
    ).not.toBeInTheDocument();
    expect(within(summary).getByText(/total:/i)).toHaveTextContent(
      "Total: 22,5 g de hidratos",
    );

    await user.click(
      screen.getByRole("button", { name: /confirmar comida/i }),
    );

    expect(
      await screen.findByText(/comida guardada: 22,5 g de hidratos/i),
    ).toBeInTheDocument();

    const [url, options] = fetch.mock.calls[2];
    expect(url).toBe("/api/meals");
    expect(options.method).toBe("POST");
    const body = JSON.parse(options.body);
    expect(body).toEqual({
      eatenAt: expect.any(String),
      items: [{ foodId: "food-apple", portions: 1.5 }],
    });
    expect(Number.isNaN(Date.parse(body.eatenAt))).toBe(false);
    expect(body).not.toHaveProperty("childProfileId");
    expect(screen.getByRole("button", { name: /añadir manzana/i })).toBeEnabled();
    expect(
      within(summary).getByText(/todavía no has añadido alimentos/i),
    ).toBeInTheDocument();
  });

  it("pide añadir al menos un alimento si se confirma la comida vacía", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      )
      .mockResolvedValueOnce(jsonResponse({ status: "ok", foods: [apple] }));

    render(<MealsPanel />);

    await screen.findByText("Manzana");
    await user.click(
      screen.getByRole("button", { name: /confirmar comida/i }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Añade al menos un alimento antes de confirmar la comida.",
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("rechaza porciones inválidas sin enviar la comida y permite corregirlas", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      )
      .mockResolvedValueOnce(jsonResponse({ status: "ok", foods: [apple] }));

    render(<MealsPanel />);

    await screen.findByText("Manzana");
    await user.click(screen.getByRole("button", { name: /añadir manzana/i }));

    const summary = screen.getByRole("form", { name: /resumen/i });
    const portionInput = within(summary).getByLabelText(/^porciones de manzana$/i);

    await user.clear(portionInput);
    await user.type(portionInput, "1,234");
    await user.click(
      screen.getByRole("button", { name: /confirmar comida/i }),
    );

    expect(
      await screen.findByText(/indica entre 0,25 y 20 porciones/i),
    ).toBeInTheDocument();
    expect(portionInput).toHaveAttribute("aria-invalid", "true");
    expect(portionInput).toHaveFocus();
    expect(within(summary).getByText(/total: revisa las porciones/i)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2);

    await user.clear(portionInput);
    await user.type(portionInput, "0,5");

    expect(portionInput).toHaveAttribute("aria-invalid", "false");
    expect(
      within(summary).getByText("7,5 g de hidratos", {
        selector: "p.meal-selected-item__carbs",
      }),
    ).toBeInTheDocument();
  });

  it("conserva la selección si falla el guardado y permite reintentar", async () => {
    const user = userEvent.setup();
    fetch
      .mockResolvedValueOnce(
        jsonResponse({ status: "ok", profile: linkedProfile }),
      )
      .mockResolvedValueOnce(jsonResponse({ status: "ok", foods: [apple] }))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: "ok",
            meal: { id: "meal-1", totalCarbs: 15, items: [] },
          },
          201,
        ),
      );

    render(<MealsPanel />);

    await screen.findByText("Manzana");
    await user.click(screen.getByRole("button", { name: /añadir manzana/i }));

    const summary = screen.getByRole("form", { name: /resumen/i });
    await user.click(
      screen.getByRole("button", { name: /confirmar comida/i }),
    );

    expect(
      await screen.findByText(/no se ha podido conectar con la api/i),
    ).toBeInTheDocument();
    expect(
      within(summary).getByLabelText(/^porciones de manzana$/i),
    ).toHaveValue("1");
    expect(
      screen.getByRole("button", { name: /manzana añadido/i }),
    ).toBeDisabled();

    await user.click(
      screen.getByRole("button", { name: /confirmar comida/i }),
    );

    expect(
      await screen.findByText(/comida guardada: 15 g de hidratos/i),
    ).toBeInTheDocument();
  });

  it("muestra el catálogo vacío y permite reintentar", async () => {
    const user = userEvent.setup();
    let foodsCalls = 0;

    fetch.mockImplementation(async (url) => {
      if (url === "/api/profiles/me") {
        return jsonResponse({ status: "ok", profile: linkedProfile });
      }

      if (url === "/api/foods") {
        foodsCalls += 1;
        return foodsCalls === 1
          ? jsonResponse({ status: "ok", foods: [] })
          : jsonResponse({ status: "ok", foods: [apple] });
      }

      throw new Error(`Petición inesperada: ${url}`);
    });

    render(<MealsPanel />);

    expect(
      await screen.findByText(/no hay alimentos disponibles/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /añadir manzana/i }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect(
      await screen.findByRole("button", { name: /añadir manzana/i }),
    ).toBeInTheDocument();
    expect(foodsCalls).toBe(2);
  });

  it("muestra el error de carga del catálogo y permite reintentar", async () => {
    const user = userEvent.setup();
    let foodsCalls = 0;

    fetch.mockImplementation(async (url) => {
      if (url === "/api/profiles/me") {
        return jsonResponse({ status: "ok", profile: linkedProfile });
      }

      if (url === "/api/foods") {
        foodsCalls += 1;
        if (foodsCalls === 1) {
          throw new TypeError("Failed to fetch");
        }
        return jsonResponse({ status: "ok", foods: [apple] });
      }

      throw new Error(`Petición inesperada: ${url}`);
    });

    render(<MealsPanel />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se ha podido conectar con la API",
    );

    await user.click(screen.getByRole("button", { name: /reintentar/i }));

    expect(
      await screen.findByRole("button", { name: /añadir manzana/i }),
    ).toBeInTheDocument();
  });

  it("avisa si el niño/a aún no tiene perfil vinculado y se actualiza tras vincularlo", async () => {
    const user = userEvent.setup();
    let profileCalls = 0;

    fetch.mockImplementation(async (url) => {
      if (url === "/api/profiles/me") {
        profileCalls += 1;
        return profileCalls === 1
          ? jsonResponse(
              {
                status: "error",
                code: "PROFILE_NOT_FOUND",
                message: "Perfil no encontrado",
              },
              404,
            )
          : jsonResponse({ status: "ok", profile: linkedProfile });
      }

      if (url === "/api/foods") {
        return jsonResponse({ status: "ok", foods: [apple] });
      }

      throw new Error(`Petición inesperada: ${url}`);
    });

    render(<MealsPanel />);

    expect(
      await screen.findByText(/necesitas vincular tu perfil/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /añadir manzana/i }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /ya está vinculado, actualizar/i }),
    );

    expect(
      await screen.findByRole("button", { name: /añadir manzana/i }),
    ).toBeInTheDocument();
    expect(profileCalls).toBe(2);
  });
});
