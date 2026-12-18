import { getModelCollections } from "../models/index.js";
import {
  listFoods,
  serializeFood,
} from "../services/foodCatalogService.js";

export function createFoodController(database) {
  return {
    async listFoods(_request, response, next) {
      try {
        const { foods } = getModelCollections(database);
        const catalog = await listFoods({ foods });

        return response.status(200).json({
          status: "ok",
          foods: catalog.map(serializeFood),
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}
