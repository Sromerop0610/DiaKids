import { Router } from "express";
import { createProfileController } from "../controllers/profileController.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

export function createProfileRoutes(database) {
  const router = Router();
  const controller = createProfileController(database);

  router.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  router.post(
    "/children",
    requireAuth,
    requireRole("tutor"),
    controller.createChildProfile,
  );
  router.post("/link", requireAuth, requireRole("nino"), controller.redeemLink);
  router.get(
    "/children",
    requireAuth,
    requireRole("tutor"),
    controller.listChildProfiles,
  );
  router.get("/children/:id", requireAuth, controller.getChildProfile);
  router.patch(
    "/children/:id",
    requireAuth,
    requireRole("tutor"),
    controller.updateChildProfile,
  );
  router.get(
    "/me",
    requireAuth,
    requireRole("nino"),
    controller.getOwnChildProfile,
  );

  return router;
}
