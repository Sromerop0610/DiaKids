import { ObjectId } from "mongodb";
import { GUARDIAN_CHILD_LINK_STATUS } from "../models/guardianChildLink.js";
import {
  MEAL_ITEMS_MAX,
  buildMeal,
  buildMealItem,
  normalizePortions,
} from "../models/meal.js";

const CHILD_ROLE = "nino";
const GUARDIAN_ROLE = "tutor";
const PROFILE_NOT_FOUND_MESSAGE = "Perfil no encontrado";

// Fecha ISO-8601 con hora y zona horaria explícita (`Z` o `±hh:mm`).
// Una fecha sin hora o sin zona no se interpreta con la zona del servidor.
const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

export class MealServiceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "MealServiceError";
    this.status = status;
    this.code = code;
  }
}

function toObjectId(value) {
  if (value instanceof ObjectId) {
    return value;
  }

  if (typeof value === "string" && /^[a-f\d]{24}$/i.test(value)) {
    return new ObjectId(value);
  }

  return null;
}

function invalidMeal() {
  return new MealServiceError(400, "INVALID_MEAL", "La comida no es válida");
}

function parseEatenAt(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value !== "string" || !ISO_DATE_TIME_PATTERN.test(value)) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function serializeMeal(meal) {
  return {
    id: meal._id.toString(),
    childProfileId: meal.childProfileId.toString(),
    createdBy: meal.createdBy.toString(),
    eatenAt: meal.eatenAt.toISOString(),
    items: meal.items.map((item) => ({
      foodId: item.foodId.toString(),
      name: item.name,
      portionLabel: item.portionLabel,
      carbsPerPortion: item.carbsPerPortion,
      portions: item.portions,
      carbs: item.carbs,
    })),
    totalCarbs: meal.totalCarbs,
    createdAt: meal.createdAt.toISOString(),
  };
}

async function assertUserRole(users, userId, role) {
  const objectId = toObjectId(userId);

  if (!objectId) {
    throw new MealServiceError(403, "NOT_AUTHORIZED", "No autorizado");
  }

  const user = await users.findOne({ _id: objectId, role });

  if (!user || user.role !== role) {
    throw new MealServiceError(403, "NOT_AUTHORIZED", "No autorizado");
  }

  return objectId;
}

async function resolveChildProfileId({
  childProfiles,
  guardianChildLinks,
  requesterId,
  requesterRole,
  childProfileId,
}) {
  if (requesterRole === CHILD_ROLE) {
    // El perfil del menor sale siempre del token; nunca del cuerpo.
    const profile = await childProfiles.findOne({ userId: requesterId });

    if (!profile) {
      throw new MealServiceError(
        404,
        "PROFILE_NOT_FOUND",
        PROFILE_NOT_FOUND_MESSAGE,
      );
    }

    if (childProfileId !== undefined && childProfileId !== null) {
      const providedId = toObjectId(childProfileId);

      if (!providedId || !providedId.equals(profile._id)) {
        throw new MealServiceError(403, "NOT_AUTHORIZED", "No autorizado");
      }
    }

    return profile._id;
  }

  if (requesterRole === GUARDIAN_ROLE) {
    const requestedId = toObjectId(childProfileId);

    if (!requestedId) {
      throw new MealServiceError(
        400,
        "INVALID_CHILD_PROFILE",
        "El perfil del menor no es válido",
      );
    }

    const link = await guardianChildLinks.findOne({
      guardianId: requesterId,
      childProfileId: requestedId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    });

    if (!link) {
      throw new MealServiceError(
        404,
        "PROFILE_NOT_FOUND",
        PROFILE_NOT_FOUND_MESSAGE,
      );
    }

    return requestedId;
  }

  throw new MealServiceError(403, "NOT_AUTHORIZED", "No autorizado");
}

function normalizeRequestedItems(items) {
  if (
    !Array.isArray(items) ||
    items.length === 0 ||
    items.length > MEAL_ITEMS_MAX
  ) {
    throw invalidMeal();
  }

  return items.map((item) => {
    if (!item || typeof item !== "object") {
      throw invalidMeal();
    }

    const foodId = toObjectId(item.foodId);
    const portions = normalizePortions(item.portions);

    if (!foodId || portions === null) {
      throw invalidMeal();
    }

    return { foodId, portions };
  });
}

export async function createMeal({
  users,
  childProfiles,
  guardianChildLinks,
  foods,
  meals,
  requesterId,
  requesterRole,
  childProfileId,
  eatenAt,
  items,
  now = new Date(),
}) {
  const requesterObjectId = await assertUserRole(
    users,
    requesterId,
    requesterRole,
  );
  const ownerProfileId = await resolveChildProfileId({
    childProfiles,
    guardianChildLinks,
    requesterId: requesterObjectId,
    requesterRole,
    childProfileId,
  });
  const requestedItems = normalizeRequestedItems(items);
  const eatenAtDate = parseEatenAt(eatenAt);

  if (!eatenAtDate) {
    throw invalidMeal();
  }

  const uniqueFoodIds = [
    ...new Map(
      requestedItems.map(({ foodId }) => [foodId.toHexString(), foodId]),
    ).values(),
  ];
  const catalogFoods = await foods
    .find({ _id: { $in: uniqueFoodIds } })
    .toArray();
  const catalogById = new Map(
    catalogFoods.map((food) => [food._id.toHexString(), food]),
  );

  const snapshotItems = requestedItems.map(({ foodId, portions }) => {
    const food = catalogById.get(foodId.toHexString());

    if (!food) {
      throw new MealServiceError(
        400,
        "UNKNOWN_FOOD",
        "Alimento no encontrado en el catálogo",
      );
    }

    // La instantánea copia nombre, porción e hidratos del catálogo del
    // servidor; lo que mande el cliente para esos campos se ignora.
    return buildMealItem({
      foodId: food._id,
      name: food.name,
      portionLabel: food.portionLabel,
      carbsPerPortion: food.carbsPerPortion,
      portions,
    });
  });

  let meal;

  try {
    meal = {
      _id: new ObjectId(),
      ...buildMeal({
        childProfileId: ownerProfileId,
        createdBy: requesterObjectId,
        eatenAt: eatenAtDate,
        items: snapshotItems,
        now,
      }),
    };
  } catch (error) {
    if (error instanceof TypeError) {
      throw invalidMeal();
    }

    throw error;
  }

  await meals.insertOne(meal);

  return meal;
}
