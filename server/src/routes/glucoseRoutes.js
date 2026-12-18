import { Router } from "express";
import { createGlucoseController } from "../controllers/glucoseController.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

export function createGlucoseRoutes(database) {
  const router = Router();
  const controller = createGlucoseController(database);

  router.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  router.post(
    "/",
    requireAuth,
    requireRole("nino", "tutor"),
    controller.create,
  );

  return router;
}
