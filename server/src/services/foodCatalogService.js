import { INITIAL_FOODS } from "../data/initialFoods.js";
import { FOOD_CATEGORIES, buildFood } from "../models/food.js";

function assertFoodsCollection(foods, method) {
  if (!foods || typeof foods[method] !== "function") {
    throw new TypeError("Se requiere la colección de alimentos.");
  }
}

export async function seedInitialFoods({
  foods,
  entries = INITIAL_FOODS,
  now = new Date(),
}) {
  assertFoodsCollection(foods, "bulkWrite");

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

export function serializeFood(food) {
  return {
    id: food._id.toString(),
    slug: food.slug,
    name: food.name,
    category: food.category,
    portionLabel: food.portionLabel,
    carbsPerPortion: food.carbsPerPortion,
  };
}

export async function listFoods({ foods }) {
  assertFoodsCollection(foods, "find");

  const documents = await foods
    .find({})
    .sort({ category: 1, name: 1 })
    .toArray();

  // El índice ordena las categorías alfabéticamente; la pantalla necesita el
  // orden de las comidas (desayuno, fruta, comida y merienda). Dentro de cada
  // categoría se conserva el orden alfabético por nombre.
  return documents.sort(
    (first, second) =>
      FOOD_CATEGORIES.indexOf(first.category) -
        FOOD_CATEGORIES.indexOf(second.category) ||
      first.name.localeCompare(second.name, "es"),
  );
}
