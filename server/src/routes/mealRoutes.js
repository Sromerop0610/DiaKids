import { Router } from "express";
import { createMealController } from "../controllers/mealController.js";
import { requireAuth } from "../middlewares/auth.js";

export function createMealRoutes(database) {
  const router = Router();
  const controller = createMealController(database);

  router.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  router.post("/", requireAuth, controller.createMeal);

  return router;
}
