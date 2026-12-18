import { Router } from "express";
import { createFoodController } from "../controllers/foodController.js";
import { requireAuth } from "../middlewares/auth.js";

export function createFoodRoutes(database) {
  const router = Router();
  const controller = createFoodController(database);

  router.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  router.get("/", requireAuth, controller.listFoods);

  return router;
}
