import { ObjectId } from "mongodb";
import { describe, expect, it, vi } from "vitest";
import { GUARDIAN_CHILD_LINK_STATUS } from "../src/models/guardianChildLink.js";
import { MealServiceError, createMeal } from "../src/services/mealService.js";

const now = new Date("2026-12-15T12:00:00.000Z");
const eatenAt = new Date("2026-12-15T11:30:00.000Z");

function matchesFilter(document, filter) {
  return Object.entries(filter).every(([key, expected]) => {
    const value = document[key];

    if (expected && typeof expected === "object" && "$in" in expected) {
      return expected.$in.some(
        (candidate) => value instanceof ObjectId && candidate.equals(value),
      );
    }

    if (expected instanceof ObjectId) {
      return value instanceof ObjectId && expected.equals(value);
    }

    return value === expected;
  });
}

function fakeCollection(documents) {
  return {
    documents,
    findOne: vi.fn(
      async (filter) =>
        documents.find((document) => matchesFilter(document, filter)) ?? null,
    ),
    find: vi.fn((filter) => ({
      toArray: vi.fn(async () =>
        documents.filter((document) => matchesFilter(document, filter)),
      ),
    })),
    insertOne: vi.fn(async (document) => {
      documents.push(document);
      return { insertedId: document._id };
    }),
  };
}

function createContext() {
  const ids = {
    childUserId: new ObjectId(),
    tutorUserId: new ObjectId(),
    otherTutorId: new ObjectId(),
    childProfileId: new ObjectId(),
    otherProfileId: new ObjectId(),
    appleId: new ObjectId(),
    milkId: new ObjectId(),
  };

  const users = [
    { _id: ids.childUserId, role: "nino" },
    { _id: ids.tutorUserId, role: "tutor" },
    { _id: ids.otherTutorId, role: "tutor" },
  ];
  const childProfiles = [
    { _id: ids.childProfileId, userId: ids.childUserId, nickname: "Lucía" },
  ];
  const guardianChildLinks = [
    {
      guardianId: ids.tutorUserId,
      childProfileId: ids.childProfileId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    },
    {
      guardianId: ids.otherTutorId,
      childProfileId: ids.childProfileId,
      status: GUARDIAN_CHILD_LINK_STATUS.REVOKED,
    },
  ];
  const foods = [
    {
      _id: ids.appleId,
      slug: "manzana",
      name: "Manzana",
      portionLabel: "1 manzana mediana (150 g)",
      carbsPerPortion: 15,
    },
    {
      _id: ids.milkId,
      slug: "leche-entera-vaso",
      name: "Leche entera",
      portionLabel: "1 vaso (200 ml)",
      carbsPerPortion: 10,
    },
  ];

  const meals = fakeCollection([]);

  return {
    ids,
    foods,
    meals,
    collections: {
      users: fakeCollection(users),
      childProfiles: fakeCollection(childProfiles),
      guardianChildLinks: fakeCollection(guardianChildLinks),
      foods: fakeCollection(foods),
      meals,
    },
  };
}

function createMealRequest(context, overrides = {}) {
  return createMeal({
    ...context.collections,
    requesterId: context.ids.childUserId,
    requesterRole: "nino",
    childProfileId: undefined,
    eatenAt,
    items: [{ foodId: context.ids.appleId, portions: 1 }],
    now,
    ...overrides,
  });
}

describe("servicio de comidas: permisos", () => {
  it("el menor crea la comida de su perfil y su cuenta queda como autora", async () => {
    const context = createContext();

    const meal = await createMealRequest(context, {
      items: [
        { foodId: context.ids.appleId, portions: 1.5 },
        { foodId: context.ids.milkId, portions: 2 },
      ],
    });

    expect(meal._id).toBeInstanceOf(ObjectId);
    expect(meal.childProfileId.equals(context.ids.childProfileId)).toBe(true);
    expect(meal.createdBy.equals(context.ids.childUserId)).toBe(true);
    expect(meal.eatenAt).toEqual(eatenAt);
    expect(meal.createdAt).toEqual(now);
    expect(meal.items).toEqual([
      {
        foodId: context.ids.appleId,
        name: "Manzana",
        portionLabel: "1 manzana mediana (150 g)",
        carbsPerPortion: 15,
        portions: 1.5,
        carbs: 22.5,
      },
      {
        foodId: context.ids.milkId,
        name: "Leche entera",
        portionLabel: "1 vaso (200 ml)",
        carbsPerPortion: 10,
        portions: 2,
        carbs: 20,
      },
    ]);
    expect(meal.totalCarbs).toBe(42.5);
    expect(context.collections.foods.find).toHaveBeenCalledWith({
      _id: { $in: [context.ids.appleId, context.ids.milkId] },
    });
    expect(context.meals.insertOne).toHaveBeenCalledWith(meal);
  });

  it("acepta el childProfileId del menor si es el suyo", async () => {
    const context = createContext();

    const meal = await createMealRequest(context, {
      childProfileId: context.ids.childProfileId.toString(),
    });

    expect(meal.childProfileId.equals(context.ids.childProfileId)).toBe(true);
    expect(context.meals.insertOne).toHaveBeenCalledTimes(1);
  });

  it("rechaza con 403 si el menor indica el perfil de otro menor", async () => {
    const context = createContext();

    await expect(
      createMealRequest(context, { childProfileId: context.ids.otherProfileId }),
    ).rejects.toMatchObject({
      name: "MealServiceError",
      status: 403,
      code: "NOT_AUTHORIZED",
    });
    expect(context.meals.insertOne).not.toHaveBeenCalled();
  });

  it("el tutor vinculado crea la comida del menor y queda como autor", async () => {
    const context = createContext();

    const meal = await createMealRequest(context, {
      requesterId: context.ids.tutorUserId,
      requesterRole: "tutor",
      childProfileId: context.ids.childProfileId.toString(),
    });

    expect(meal.childProfileId.equals(context.ids.childProfileId)).toBe(true);
    expect(meal.createdBy.equals(context.ids.tutorUserId)).toBe(true);
    expect(context.meals.insertOne).toHaveBeenCalledTimes(1);
  });

  it("el tutor sin vínculo activo recibe 404 y no se guarda nada", async () => {
    const context = createContext();

    await expect(
      createMealRequest(context, {
        requesterId: context.ids.otherTutorId,
        requesterRole: "tutor",
        childProfileId: context.ids.childProfileId,
      }),
    ).rejects.toMatchObject({ status: 404, code: "PROFILE_NOT_FOUND" });
    expect(context.meals.insertOne).not.toHaveBeenCalled();
  });

  it("el tutor debe indicar un childProfileId válido", async () => {
    const context = createContext();

    await expect(
      createMealRequest(context, {
        requesterId: context.ids.tutorUserId,
        requesterRole: "tutor",
      }),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_CHILD_PROFILE" });
    await expect(
      createMealRequest(context, {
        requesterId: context.ids.tutorUserId,
        requesterRole: "tutor",
        childProfileId: "no-es-un-id",
      }),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_CHILD_PROFILE" });
    expect(context.meals.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza si el usuario no tiene el rol indicado", async () => {
    const context = createContext();

    await expect(
      createMealRequest(context, { requesterRole: "tutor" }),
    ).rejects.toMatchObject({ status: 403, code: "NOT_AUTHORIZED" });
    expect(context.meals.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza con MealServiceError un identificador de usuario no válido", async () => {
    const context = createContext();

    await expect(
      createMealRequest(context, { requesterId: "no-es-un-id" }),
    ).rejects.toBeInstanceOf(MealServiceError);
  });
});

describe("servicio de comidas: instantánea", () => {
  it("copia nombre, porción e hidratos del catálogo aunque la petición envíe otros valores", async () => {
    const context = createContext();

    const meal = await createMealRequest(context, {
      items: [
        {
          foodId: context.ids.appleId,
          portions: 1,
          name: "Galleta",
          portionLabel: "1 unidad",
          carbsPerPortion: 99,
          carbs: 0,
        },
      ],
    });

    expect(meal.items).toEqual([
      {
        foodId: context.ids.appleId,
        name: "Manzana",
        portionLabel: "1 manzana mediana (150 g)",
        carbsPerPortion: 15,
        portions: 1,
        carbs: 15,
      },
    ]);
    expect(meal.totalCarbs).toBe(15);
  });

  it("conserva la instantánea aunque después cambie el alimento en el catálogo", async () => {
    const context = createContext();

    await createMealRequest(context, {
      items: [{ foodId: context.ids.appleId, portions: 2 }],
    });

    const apple = context.foods.find((food) =>
      food._id.equals(context.ids.appleId),
    );
    apple.name = "Manzana Golden";
    apple.portionLabel = "1 manzana grande (200 g)";
    apple.carbsPerPortion = 18;

    const savedMeal = context.meals.documents[0];
    const laterMeal = await createMealRequest(context, {
      items: [{ foodId: context.ids.appleId, portions: 2 }],
    });

    expect(savedMeal.items[0]).toMatchObject({
      foodId: context.ids.appleId,
      name: "Manzana",
      portionLabel: "1 manzana mediana (150 g)",
      carbsPerPortion: 15,
      carbs: 30,
    });
    expect(savedMeal.totalCarbs).toBe(30);
    expect(laterMeal.items[0]).toMatchObject({
      name: "Manzana Golden",
      portionLabel: "1 manzana grande (200 g)",
      carbsPerPortion: 18,
      carbs: 36,
    });
    expect(laterMeal.totalCarbs).toBe(36);
  });
});

describe("servicio de comidas: datos no válidos", () => {
  it("rechaza un alimento que no está en el catálogo sin guardar nada", async () => {
    const context = createContext();

    await expect(
      createMealRequest(context, {
        items: [{ foodId: new ObjectId(), portions: 1 }],
      }),
    ).rejects.toMatchObject({ status: 400, code: "UNKNOWN_FOOD" });
    expect(context.meals.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza porciones o líneas mal formadas sin guardar nada", async () => {
    const invalidInputs = [
      [],
      "manzana",
      [null],
      [{ foodId: "no-es-un-id", portions: 1 }],
      [{ foodId: "apple", portions: 0 }],
      [{ foodId: "apple", portions: 0.24 }],
      [{ foodId: "apple", portions: 20.01 }],
      [{ foodId: "apple", portions: "2" }],
      Array.from({ length: 31 }, () => ({ foodId: "apple", portions: 1 })),
    ];

    for (const input of invalidInputs) {
      const context = createContext();
      const items = Array.isArray(input)
        ? input.map((item) =>
            item && item.foodId === "apple"
              ? { ...item, foodId: context.ids.appleId }
              : item,
          )
        : input;

      await expect(createMealRequest(context, { items })).rejects.toMatchObject({
        status: 400,
        code: "INVALID_MEAL",
      });
      expect(context.meals.insertOne).not.toHaveBeenCalled();
    }
  });

  it("rechaza una comida con hora futura o sin fecha", async () => {
    const context = createContext();

    await expect(
      createMealRequest(context, {
        eatenAt: new Date(now.getTime() + 60_000),
      }),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_MEAL" });
    await expect(
      createMealRequest(context, { eatenAt: undefined }),
    ).rejects.toMatchObject({ status: 400, code: "INVALID_MEAL" });
    expect(context.meals.insertOne).not.toHaveBeenCalled();
  });

  it("acepta eatenAt en ISO-8601 con zona y rechaza formatos sin hora o sin zona", async () => {
    const context = createContext();
    const meal = await createMealRequest(context, {
      eatenAt: "2026-12-15T11:30:00.000Z",
    });

    expect(meal.eatenAt).toEqual(eatenAt);

    for (const eatenAt of [
      "2026-12-15",
      "2026-12-15T11:30:00",
      "2026-12-15 11:30:00Z",
      "mañana",
      1765798200000,
      null,
    ]) {
      const invalidContext = createContext();

      await expect(
        createMealRequest(invalidContext, { eatenAt }),
      ).rejects.toMatchObject({ status: 400, code: "INVALID_MEAL" });
      expect(invalidContext.meals.insertOne).not.toHaveBeenCalled();
    }
  });
});
