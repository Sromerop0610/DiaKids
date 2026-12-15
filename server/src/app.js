import express from "express";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import { createHealthRoutes } from "./routes/healthRoutes.js";
import { createAuthRoutes } from "./routes/authRoutes.js";
import { createGlucoseRoutes } from "./routes/glucoseRoutes.js";
import { createProfileRoutes } from "./routes/profileRoutes.js";
import { createFoodRoutes } from "./routes/foodRoutes.js";
import { createMealRoutes } from "./routes/mealRoutes.js";

export function createApp(database) {
  const app = express();

  app.use(express.json());
  app.use("/api", createHealthRoutes(database));
  app.use("/api/auth", createAuthRoutes(database));
  app.use("/api/glucose", createGlucoseRoutes(database));
  app.use("/api/profiles", createProfileRoutes(database));
  app.use("/api/foods", createFoodRoutes(database));
  app.use("/api/meals", createMealRoutes(database));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
