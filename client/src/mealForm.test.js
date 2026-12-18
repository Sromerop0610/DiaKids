import { describe, expect, it } from "vitest";
import {
  buildMealPayload,
  calculateLineCarbs,
  calculateTotalCarbs,
  formatCarbs,
  formatPortions,
  groupFoodsByCategory,
  parsePortions,
} from "./mealForm.js";

const apple = {
  id: "food-apple",
  name: "Manzana",
  category: "fruta",
  portionLabel: "1 manzana mediana (150 g)",
  carbsPerPortion: 15,
};

const milk = {
  id: "food-milk",
  name: "Leche entera",
  category: "desayuno",
  portionLabel: "1 vaso (200 ml)",
  carbsPerPortion: 10,
};

describe("parsePortions", () => {
  it("acepta porciones válidas con coma o punto", () => {
    expect(parsePortions("1")).toBe(1);
    expect(parsePortions("1,5")).toBe(1.5);
    expect(parsePortions(" 0,25 ")).toBe(0.25);
    expect(parsePortions("20")).toBe(20);
    expect(parsePortions("1.25")).toBe(1.25);
  });

  it.each([
    "",
    " ",
    "abc",
    "0",
    "0,2",
    "-1",
    "20,01",
    "1,234",
    "1e2",
    ".5",
    "1,2,3",
  ])("rechaza la porción inválida %j", (value) => {
    expect(parsePortions(value)).toBeNull();
  });
});

describe("cálculo de hidratos", () => {
  it("calcula los hidratos de una línea redondeando a 2 decimales", () => {
    expect(calculateLineCarbs(apple, 1.5)).toBe(22.5);
    expect(calculateLineCarbs({ carbsPerPortion: 1.7 }, 0.25)).toBe(0.43);
  });

  it("suma las líneas ya redondeadas como hace el servidor", () => {
    const total = calculateTotalCarbs([
      { food: { carbsPerPortion: 1.7 }, portions: 0.25 },
      { food: { carbsPerPortion: 1.7 }, portions: 0.25 },
    ]);

    expect(total).toBe(0.86);
  });

  it("formatea porciones e hidratos en español", () => {
    expect(formatPortions(1.5)).toBe("1,5");
    expect(formatCarbs(22.5)).toBe("22,5");
    expect(formatCarbs(Number.NaN)).toBe("—");
  });
});

describe("groupFoodsByCategory", () => {
  it("agrupa por categorías en orden y deja los alimentos completos", () => {
    const groups = groupFoodsByCategory([
      apple,
      { ...milk, id: "food-rice", name: "Arroz", category: "comida" },
      milk,
      { ...apple, id: "food-other", name: "Barrita", category: "desconocida" },
    ]);

    expect(groups.map((group) => group.label)).toEqual([
      "Desayuno",
      "Fruta",
      "Comida",
      "Otros",
    ]);
    expect(groups[0].foods).toEqual([milk]);
    expect(groups[1].foods).toEqual([apple]);
    expect(groups[2].foods).toEqual([
      expect.objectContaining({ name: "Arroz" }),
    ]);
    expect(groups[3].foods).toEqual([
      expect.objectContaining({ name: "Barrita" }),
    ]);
  });
});

describe("buildMealPayload", () => {
  it("envía solo foodId y porciones para el niño, sin childProfileId", () => {
    const payload = buildMealPayload({
      selectedItems: [{ food: apple, portions: 1.5 }],
      eatenAt: "2026-12-15T12:00:00.000Z",
    });

    expect(payload).toEqual({
      eatenAt: "2026-12-15T12:00:00.000Z",
      items: [{ foodId: "food-apple", portions: 1.5 }],
    });
    expect(payload).not.toHaveProperty("childProfileId");
  });

  it("incluye childProfileId cuando se indica para el tutor", () => {
    const payload = buildMealPayload({
      selectedItems: [{ food: milk, portions: 2 }],
      eatenAt: "2026-12-15T12:00:00.000Z",
      childProfileId: "profile-1",
    });

    expect(payload).toEqual({
      childProfileId: "profile-1",
      eatenAt: "2026-12-15T12:00:00.000Z",
      items: [{ foodId: "food-milk", portions: 2 }],
    });
  });
});
