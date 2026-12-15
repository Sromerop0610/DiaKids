import { INITIAL_FOODS } from "../data/initialFoods.js";
import { buildFood } from "../models/food.js";

function assertFoodsCollection(foods) {
  if (!foods || typeof foods.bulkWrite !== "function") {
    throw new TypeError("Se requiere la colección de alimentos.");
  }
}

export async function seedInitialFoods({
  foods,
  entries = INITIAL_FOODS,
  now = new Date(),
}) {
  assertFoodsCollection(foods);

  if (!Array.isArray(entries) || entries.length === 0) {
    throw new TypeError("Se requiere al menos un alimento para sembrar.");
  }

  const documents = entries.map((entry) => buildFood({ ...entry, now }));

  // `$setOnInsert` deja intacto un alimento ya guardado: una edición manual
  // del catálogo sobrevive a una nueva siembra y el historial de comidas
  // conserva su instantánea.
  const operations = documents.map((document) => ({
    updateOne: {
      filter: { slug: document.slug },
      update: { $setOnInsert: document },
      upsert: true,
    },
  }));

  const result = await foods.bulkWrite(operations, { ordered: false });
  const inserted = result.upsertedCount ?? 0;

  return {
    inserted,
    existing: documents.length - inserted,
    total: documents.length,
  };
}
