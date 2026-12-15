import { ObjectId } from "mongodb";
import { describe, expect, it, vi } from "vitest";
import {
  MEAL_COLLECTION,
  MEAL_ITEMS_MAX,
  MEAL_PORTIONS_MAX,
  MEAL_PORTIONS_MIN,
  buildMeal,
  buildMealItem,
  mealIndexes,
  normalizePortions,
  roundCarbs,
} from "../src/models/meal.js";
import { MODEL_COLLECTIONS, getModelCollections } from "../src/models/index.js";

const now = new Date("2026-12-15T12:00:00.000Z");
const eatenAt = new Date("2026-12-15T11:30:00.000Z");
const childProfileId = new ObjectId();
const createdBy = new ObjectId();
const foodId = new ObjectId();

function validItem(overrides = {}) {
  return {
    foodId,
    name: "Manzana",
    portionLabel: "1 manzana mediana (150 g)",
    carbsPerPortion: 15,
    portions: 1,
    ...overrides,
  };
}

function validMeal(overrides = {}) {
  return {
    childProfileId,
    createdBy,
    eatenAt,
    items: [validItem()],
    now,
    ...overrides,
  };
}

describe("modelo de comidas", () => {
  it("usa la colección meals con índice para el historial del menor", () => {
    expect(MEAL_COLLECTION).toBe("meals");
    expect(MODEL_COLLECTIONS.map(({ name }) => name)).toContain(MEAL_COLLECTION);

    const index = mealIndexes.find(({ name }) => name === "meals_by_child_eaten_at");

    expect(index.key).toEqual({ childProfileId: 1, eatenAt: -1 });

    const database = {
      db: {
        collection: vi.fn((name) => ({ name })),
      },
    };

    expect(getModelCollections(database).meals.name).toBe(MEAL_COLLECTION);
  });

  it("normaliza porciones a dos decimales dentro del rango acordado", () => {
    expect(normalizePortions(0.5)).toBe(0.5);
    expect(normalizePortions(1.5)).toBe(1.5);
    expect(normalizePortions(0.254)).toBe(0.25);
    expect(normalizePortions(MEAL_PORTIONS_MIN)).toBe(MEAL_PORTIONS_MIN);
    expect(normalizePortions(MEAL_PORTIONS_MAX)).toBe(MEAL_PORTIONS_MAX);

    for (const portions of [
      0,
      -1,
      0.24,
      20.01,
      "1",
      Number.NaN,
      Number.POSITIVE_INFINITY,
      null,
    ]) {
      expect(normalizePortions(portions)).toBeNull();
    }
  });

  it("redondea los hidratos a dos decimales sin arrastrar errores de coma flotante", () => {
    expect(roundCarbs(22.5)).toBe(22.5);
    expect(roundCarbs(0.1 + 0.2)).toBe(0.3);
    expect(roundCarbs(1.006)).toBe(1.01);
    expect(roundCarbs(4.444)).toBe(4.44);
  });

  it("construye una línea de comida con los hidratos calculados", () => {
    const item = buildMealItem(validItem({ portions: 1.5 }));

    expect(item).toEqual({
      foodId,
      name: "Manzana",
      portionLabel: "1 manzana mediana (150 g)",
      carbsPerPortion: 15,
      portions: 1.5,
      carbs: 22.5,
    });
  });

  it("rechaza líneas de comida con datos no válidos", () => {
    expect(() => buildMealItem(validItem({ foodId: "manzana" }))).toThrow(TypeError);
    expect(() => buildMealItem(validItem({ name: "  " }))).toThrow(TypeError);
    expect(() => buildMealItem(validItem({ portionLabel: "" }))).toThrow(TypeError);
    expect(() => buildMealItem(validItem({ carbsPerPortion: 0 }))).toThrow(TypeError);
    expect(() => buildMealItem(validItem({ portions: 0 }))).toThrow(TypeError);
  });

  it("construye la comida con total redondeado a partir de las líneas", () => {
    const meal = buildMeal(
      validMeal({
        items: [
          validItem({ portions: 0.33 }),
          validItem({ carbsPerPortion: 10, portions: 1.5 }),
        ],
      }),
    );

    expect(meal.items[0].carbs).toBe(4.95);
    expect(meal.items[1].carbs).toBe(15);
    expect(meal.totalCarbs).toBe(19.95);
    expect(meal.createdAt).toEqual(now);
  });

  it("suma las líneas ya redondeadas para que el total coincida con lo mostrado", () => {
    const meal = buildMeal(
      validMeal({
        items: [
          validItem({ carbsPerPortion: 0.1 }),
          validItem({ carbsPerPortion: 0.2 }),
        ],
      }),
    );

    expect(meal.totalCarbs).toBe(0.3);
  });

  it("rechaza comidas sin líneas, con demasiadas líneas o con líneas mal formadas", () => {
    expect(() => buildMeal(validMeal({ items: [] }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ items: "manzana" }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ items: [null] }))).toThrow(TypeError);

    const tooMany = Array.from({ length: MEAL_ITEMS_MAX + 1 }, () => validItem());

    expect(() => buildMeal(validMeal({ items: tooMany }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ items: Array(MEAL_ITEMS_MAX).fill(validItem()) }))).not.toThrow();
  });

  it("rechaza una hora futura, fechas u ObjectIds no válidos", () => {
    const future = new Date(now.getTime() + 60_000);

    expect(() => buildMeal(validMeal({ eatenAt: future }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ eatenAt: new Date("no-es-fecha") }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ now: new Date("no-es-fecha") }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ childProfileId: "perfil" }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ createdBy: "tutor" }))).toThrow(TypeError);
    expect(() => buildMeal(validMeal({ eatenAt: now }))).not.toThrow();
  });
});
