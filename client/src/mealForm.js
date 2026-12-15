export const PORTIONS_MIN = 0.25;
export const PORTIONS_MAX = 20;

export const MEAL_CATEGORIES = [
  { id: "desayuno", label: "Desayuno" },
  { id: "fruta", label: "Fruta" },
  { id: "comida", label: "Comida" },
  { id: "merienda", label: "Merienda" },
];

const OTHER_CATEGORY = { id: "otros", label: "Otros" };
const numberFormatter = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 2,
});

export function roundCarbs(value) {
  return Math.round(value * 100) / 100;
}

export function parsePortions(value) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().replace(",", ".");

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const portions = Number(normalized);

  if (
    !Number.isFinite(portions) ||
    portions < PORTIONS_MIN ||
    portions > PORTIONS_MAX
  ) {
    return null;
  }

  return roundCarbs(portions);
}

export function formatPortions(value) {
  return String(value).replace(".", ",");
}

export function formatCarbs(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }

  return numberFormatter.format(value);
}

export function calculateLineCarbs(food, portions) {
  return roundCarbs(portions * food.carbsPerPortion);
}

export function calculateTotalCarbs(selectedItems) {
  const total = selectedItems.reduce(
    (sum, item) => sum + calculateLineCarbs(item.food, item.portions),
    0,
  );

  return roundCarbs(total);
}

export function groupFoodsByCategory(foods) {
  if (!Array.isArray(foods)) {
    return [];
  }

  const groups = MEAL_CATEGORIES.map((category) => ({
    ...category,
    foods: [],
  }));
  const otherGroup = { ...OTHER_CATEGORY, foods: [] };

  for (const food of foods) {
    let group = groups.find((category) => category.id === food.category);

    if (!group) {
      group = otherGroup;
    }

    group.foods.push(food);
  }

  return [...groups, otherGroup].filter((group) => group.foods.length > 0);
}

export function buildMealPayload({
  selectedItems,
  eatenAt = new Date().toISOString(),
  childProfileId,
} = {}) {
  const payload = {
    eatenAt,
    items: Array.isArray(selectedItems)
      ? selectedItems.map((item) => ({
          foodId: item.food.id,
          portions: item.portions,
        }))
      : [],
  };

  if (typeof childProfileId === "string" && childProfileId.length > 0) {
    payload.childProfileId = childProfileId;
  }

  return payload;
}
