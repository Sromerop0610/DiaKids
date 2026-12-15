import { ObjectId } from "mongodb";
import {
  normalizeCarbsPerPortion,
  normalizeFoodName,
  normalizePortionLabel,
} from "./food.js";

export const MEAL_COLLECTION = "meals";
export const MEAL_PORTIONS_MIN = 0.25;
export const MEAL_PORTIONS_MAX = 20;
export const MEAL_ITEMS_MAX = 30;

export const mealIndexes = [
  {
    // Historial de un menor ordenado de más reciente a más antiguo (DKS-S5-01).
    key: { childProfileId: 1, eatenAt: -1 },
    name: "meals_by_child_eaten_at",
  },
];

export function roundCarbs(value) {
  return Math.round(value * 100) / 100;
}

export function normalizePortions(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  const portions = roundCarbs(value);

  if (portions < MEAL_PORTIONS_MIN || portions > MEAL_PORTIONS_MAX) {
    return null;
  }

  return portions;
}

export function buildMealItem({
  foodId,
  name,
  portionLabel,
  carbsPerPortion,
  portions,
}) {
  if (!(foodId instanceof ObjectId)) {
    throw new TypeError("foodId debe ser un ObjectId.");
  }

  const normalizedName = normalizeFoodName(name);

  if (!normalizedName) {
    throw new TypeError("El nombre del alimento de la comida no es válido.");
  }

  const normalizedPortionLabel = normalizePortionLabel(portionLabel);

  if (!normalizedPortionLabel) {
    throw new TypeError("La porción del alimento de la comida no es válida.");
  }

  const normalizedCarbsPerPortion = normalizeCarbsPerPortion(carbsPerPortion);

  if (normalizedCarbsPerPortion === null) {
    throw new TypeError("Los hidratos por porción de la comida no son válidos.");
  }

  const normalizedPortions = normalizePortions(portions);

  if (normalizedPortions === null) {
    throw new TypeError(
      `Las porciones deben ser un número entre ${MEAL_PORTIONS_MIN} y ${MEAL_PORTIONS_MAX}.`,
    );
  }

  return {
    foodId,
    name: normalizedName,
    portionLabel: normalizedPortionLabel,
    carbsPerPortion: normalizedCarbsPerPortion,
    portions: normalizedPortions,
    carbs: roundCarbs(normalizedPortions * normalizedCarbsPerPortion),
  };
}

export function buildMeal({
  childProfileId,
  createdBy,
  eatenAt,
  items,
  now = new Date(),
}) {
  if (!(childProfileId instanceof ObjectId)) {
    throw new TypeError("childProfileId debe ser un ObjectId.");
  }

  if (!(createdBy instanceof ObjectId)) {
    throw new TypeError("createdBy debe ser un ObjectId.");
  }

  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError("now debe ser una fecha válida.");
  }

  if (!(eatenAt instanceof Date) || Number.isNaN(eatenAt.getTime())) {
    throw new TypeError("eatenAt debe ser una fecha válida.");
  }

  if (eatenAt.getTime() > now.getTime()) {
    throw new TypeError("La hora de la comida no puede ser futura.");
  }

  if (
    !Array.isArray(items) ||
    items.length < 1 ||
    items.length > MEAL_ITEMS_MAX
  ) {
    throw new TypeError(
      `La comida debe tener entre 1 y ${MEAL_ITEMS_MAX} alimentos.`,
    );
  }

  const snapshotItems = items.map((item) => {
    if (!item || typeof item !== "object") {
      throw new TypeError("Cada alimento de la comida debe ser un objeto.");
    }

    return buildMealItem(item);
  });

  // El total suma las líneas ya redondeadas para que coincida siempre con
  // lo que se muestra en pantalla.
  const totalCarbs = roundCarbs(
    snapshotItems.reduce((total, item) => total + item.carbs, 0),
  );

  return {
    childProfileId,
    createdBy,
    eatenAt,
    items: snapshotItems,
    totalCarbs,
    createdAt: now,
  };
}
