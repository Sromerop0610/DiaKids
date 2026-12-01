import { Router } from "express";
import { createHealthController } from "../controllers/healthController.js";

export function createHealthRoutes(database) {
  const router = Router();
  router.get("/health", createHealthController(database));
  return router;
}
