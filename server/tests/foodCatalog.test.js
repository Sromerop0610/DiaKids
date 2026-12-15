import { describe, expect, it, vi } from "vitest";
import {
  INITIAL_FOODS,
  INITIAL_FOODS_SOURCE_NOTE,
} from "../src/data/initialFoods.js";
import {
  FOOD_CARBS_MAX_PER_PORTION,
  FOOD_CATEGORIES,
  FOOD_COLLECTION,
  buildFood,
  foodIndexes,
  normalizeCarbsPerPortion,
  normalizeFoodName,
  normalizeFoodSlug,
  normalizePortionLabel,
} from "../src/models/food.js";
import { MODEL_COLLECTIONS, getModelCollections } from "../src/models/index.js";
import { seedInitialFoods } from "../src/services/foodCatalogService.js";

const now = new Date("2026-12-15T09:00:00.000Z");

function validFood(overrides = {}) {
  return {
    slug: "manzana",
    name: "Manzana",
    category: "fruta",
    portionLabel: "1 manzana mediana (150 g)",
    carbsPerPortion: 15,
    ...overrides,
  };
}

function fakeFoodsCollection(result = { upsertedCount: INITIAL_FOODS.length }) {
  return {
    bulkWrite: vi.fn().mockResolvedValue(result),
  };
}

describe("modelo de alimentos", () => {
  it("usa el nombre de colección acordado y se registra en el modelo", () => {
    expect(FOOD_COLLECTION).toBe("foods");
    expect(MODEL_COLLECTIONS.map(({ name }) => name)).toContain(FOOD_COLLECTION);

    const database = {
      db: {
        collection: vi.fn((name) => ({ name })),
      },
    };

    expect(getModelCollections(database).foods.name).toBe(FOOD_COLLECTION);
  });

  it("define el índice único por slug y el de categoría", () => {
    const unique = foodIndexes.find(({ name }) => name === "uniq_food_slug");
    const byCategory = foodIndexes.find(
      ({ name }) => name === "foods_by_category_name",
    );

    expect(unique.unique).toBe(true);
    expect(unique.key).toEqual({ slug: 1 });
    expect(byCategory.key).toEqual({ category: 1, name: 1 });
  });

  it("construye un documento válido y normaliza espacios", () => {
    const food = buildFood({
      ...validFood({ name: "  Manzana   Golden  " }),
      now,
    });

    expect(food).toEqual({
      slug: "manzana",
      name: "Manzana Golden",
      category: "fruta",
      portionLabel: "1 manzana mediana (150 g)",
      carbsPerPortion: 15,
      createdAt: now,
      updatedAt: now,
    });
  });

  it("guarda los hidratos con dos decimales", () => {
    expect(normalizeCarbsPerPortion(14.567)).toBe(14.57);
    expect(buildFood(validFood({ carbsPerPortion: 14.567 })).carbsPerPortion).toBe(
      14.57,
    );
  });

  it("rechaza hidratos que no son un número válido", () => {
    for (const carbsPerPortion of [
      0,
      -5,
      "15",
      Number.NaN,
      Number.POSITIVE_INFINITY,
      null,
      FOOD_CARBS_MAX_PER_PORTION + 1,
    ]) {
      expect(() => buildFood(validFood({ carbsPerPortion }))).toThrow(TypeError);
    }

    expect(normalizeCarbsPerPortion(FOOD_CARBS_MAX_PER_PORTION)).toBe(
      FOOD_CARBS_MAX_PER_PORTION,
    );
  });

  it("rechaza nombre, porción, categoría y slug no válidos", () => {
    expect(() => buildFood(validFood({ name: "   " }))).toThrow(TypeError);
    expect(() => buildFood(validFood({ name: "Manzana\u0007" }))).toThrow(
      TypeError,
    );
    expect(() => buildFood(validFood({ portionLabel: "" }))).toThrow(TypeError);
    expect(() => buildFood(validFood({ category: "cena" }))).toThrow(TypeError);
    expect(() => buildFood(validFood({ slug: "Manzana Golden" }))).toThrow(
      TypeError,
    );
    expect(() => buildFood(validFood({ now: new Date("no-es-fecha") }))).toThrow(
      TypeError,
    );

    expect(normalizeFoodName("  Manzana  ")).toBe("Manzana");
    expect(normalizePortionLabel(" 1 vaso ")).toBe("1 vaso");
    expect(normalizeFoodSlug("  Manzana  ")).toBe("manzana");
  });
});

describe("catálogo inicial de alimentos", () => {
  it("incluye 18 alimentos ficticios con slugs únicos y categorías válidas", () => {
    expect(INITIAL_FOODS).toHaveLength(18);

    const slugs = new Set();
    const categories = new Set();

    for (const food of INITIAL_FOODS) {
      expect(slugs.has(food.slug)).toBe(false);
      slugs.add(food.slug);
      categories.add(food.category);
    }

    expect([...categories].sort()).toEqual([...FOOD_CATEGORIES].sort());
  });

  it("documenta que los datos son ficticios y no clínicos", () => {
    expect(INITIAL_FOODS_SOURCE_NOTE).toMatch(/ficticios/i);
    expect(INITIAL_FOODS_SOURCE_NOTE).toMatch(/no son de uso clínico/i);
  });

  it("produce documentos válidos para todos los alimentos", () => {
    for (const food of INITIAL_FOODS) {
      const document = buildFood({ ...food, now });

      expect(document.slug).toBe(food.slug);
      expect(document.carbsPerPortion).toBeGreaterThan(0);
      expect(document.portionLabel.length).toBeGreaterThan(0);
    }
  });
});

describe("siembra del catálogo", () => {
  it("inserta cada alimento por slug sin pisar los ya guardados", async () => {
    const foods = fakeFoodsCollection();

    const summary = await seedInitialFoods({ foods, now });

    expect(summary).toEqual({ inserted: 18, existing: 0, total: 18 });

    const [operations, options] = foods.bulkWrite.mock.calls[0];

    expect(options).toEqual({ ordered: false });
    expect(operations).toHaveLength(18);

    for (const { updateOne } of operations) {
      expect(updateOne.upsert).toBe(true);
      expect(updateOne.update).toHaveProperty("$setOnInsert");
      expect(updateOne.update).not.toHaveProperty("$set");
      expect(updateOne.filter).toEqual({ slug: updateOne.update.$setOnInsert.slug });
    }
  });

  it("no duplica alimentos al sembrar dos veces", async () => {
    const foods = fakeFoodsCollection({ upsertedCount: 0 });

    const summary = await seedInitialFoods({ foods, now });

    expect(summary).toEqual({ inserted: 0, existing: 18, total: 18 });
  });

  it("no escribe nada si un alimento del catálogo no es válido", async () => {
    const foods = fakeFoodsCollection();

    await expect(
      seedInitialFoods({
        foods,
        now,
        entries: [validFood({ carbsPerPortion: 0 })],
      }),
    ).rejects.toThrow(TypeError);
    expect(foods.bulkWrite).not.toHaveBeenCalled();
  });

  it("rechaza una colección o una lista de alimentos no válidas", async () => {
    await expect(seedInitialFoods({ foods: {} })).rejects.toThrow(TypeError);
    await expect(
      seedInitialFoods({ foods: fakeFoodsCollection(), entries: [] }),
    ).rejects.toThrow(TypeError);
  });
});
