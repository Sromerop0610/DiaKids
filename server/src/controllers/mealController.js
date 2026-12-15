import { getModelCollections } from "../models/index.js";
import { createMeal, serializeMeal } from "../services/mealService.js";

export function createMealController(database) {
  return {
    async createMeal(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const meal = await createMeal({
          users: database.users,
          ...collections,
          requesterId: request.user.id,
          requesterRole: request.user.role,
          childProfileId: request.body?.childProfileId,
          eatenAt: request.body?.eatenAt,
          items: request.body?.items,
        });

        return response.status(201).json({
          status: "ok",
          meal: serializeMeal(meal),
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}
