export const FOOD_COLLECTION = "foods";

export const FOOD_CATEGORY = Object.freeze({
  BREAKFAST: "desayuno",
  FRUIT: "fruta",
  MEAL: "comida",
  SNACK: "merienda",
});

export const FOOD_CATEGORIES = Object.freeze(Object.values(FOOD_CATEGORY));

export const FOOD_NAME_MAX_LENGTH = 60;
export const FOOD_PORTION_LABEL_MAX_LENGTH = 60;
export const FOOD_SLUG_MAX_LENGTH = 80;

// Tope de seguridad: ningún alimento del prototipo llega a esta cifra.
// Evita que un documento del catálogo dispare el total de una comida.
export const FOOD_CARBS_MAX_PER_PORTION = 150;

export const FOOD_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const foodIndexes = [
  {
    // El slug identifica el alimento entre siembras y evita duplicados.
    key: { slug: 1 },
    name: "uniq_food_slug",
    unique: true,
  },
  {
    key: { category: 1, name: 1 },
    name: "foods_by_category_name",
  },
];

function hasControlCharacters(value) {
  for (const character of value) {
    const codePoint = character.codePointAt(0);

    if (codePoint <= 0x1f || codePoint === 0x7f) {
      return true;
    }
  }

  return false;
}

function normalizeText(value, maxLength) {
  if (typeof value !== "string" || hasControlCharacters(value)) {
    return null;
  }

  const text = value.trim().replace(/\s+/g, " ");

  if (text.length < 1 || text.length > maxLength) {
    return null;
  }

  return text;
}

export function normalizeFoodSlug(value) {
  if (typeof value !== "string") {
    return null;
  }

  const slug = value.trim().toLowerCase();

  if (slug.length > FOOD_SLUG_MAX_LENGTH || !FOOD_SLUG_PATTERN.test(slug)) {
    return null;
  }

  return slug;
}

export function normalizeFoodName(value) {
  return normalizeText(value, FOOD_NAME_MAX_LENGTH);
}

export function normalizePortionLabel(value) {
  return normalizeText(value, FOOD_PORTION_LABEL_MAX_LENGTH);
}

export function normalizeFoodCategory(value) {
  if (typeof value !== "string" || !FOOD_CATEGORIES.includes(value)) {
    return null;
  }

  return value;
}

export function normalizeCarbsPerPortion(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  // Se guarda con dos decimales para evitar los errores de coma flotante
  // al multiplicar porciones en la comida.
  const carbs = Math.round(value * 100) / 100;

  if (carbs <= 0 || carbs > FOOD_CARBS_MAX_PER_PORTION) {
    return null;
  }

  return carbs;
}

export function buildFood({
  slug,
  name,
  category,
  portionLabel,
  carbsPerPortion,
  now = new Date(),
}) {
  const normalizedSlug = normalizeFoodSlug(slug);

  if (!normalizedSlug) {
    throw new TypeError("El identificador del alimento no es válido.");
  }

  const normalizedName = normalizeFoodName(name);

  if (!normalizedName) {
    throw new TypeError(
      `El nombre del alimento debe tener entre 1 y ${FOOD_NAME_MAX_LENGTH} caracteres válidos.`,
    );
  }

  const normalizedCategory = normalizeFoodCategory(category);

  if (!normalizedCategory) {
    throw new TypeError(
      `La categoría debe ser una de: ${FOOD_CATEGORIES.join(", ")}.`,
    );
  }

  const normalizedPortionLabel = normalizePortionLabel(portionLabel);

  if (!normalizedPortionLabel) {
    throw new TypeError(
      `La porción debe tener entre 1 y ${FOOD_PORTION_LABEL_MAX_LENGTH} caracteres válidos.`,
    );
  }

  const normalizedCarbs = normalizeCarbsPerPortion(carbsPerPortion);

  if (normalizedCarbs === null) {
    throw new TypeError(
      `Los hidratos por porción deben ser un número mayor que 0 y como máximo ${FOOD_CARBS_MAX_PER_PORTION}.`,
    );
  }

  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError("now debe ser una fecha válida.");
  }

  return {
    slug: normalizedSlug,
    name: normalizedName,
    category: normalizedCategory,
    portionLabel: normalizedPortionLabel,
    carbsPerPortion: normalizedCarbs,
    createdAt: now,
    updatedAt: now,
  };
}
