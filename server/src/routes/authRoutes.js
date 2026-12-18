import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import { requireAuth } from "../middlewares/auth.js";

export function createAuthRoutes(database) {
  const router = Router();
  const controller = createAuthController(database);

  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.get("/me", requireAuth, (req, res) => {
    res.status(200).json({ status: "ok", user: req.user });
  });

  return router;
}
