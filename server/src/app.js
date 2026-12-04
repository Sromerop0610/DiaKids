import express from "express";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import { createHealthRoutes } from "./routes/healthRoutes.js";

export function createApp(database) {
  const app = express();

  app.use(express.json());
  app.use("/api", createHealthRoutes(database));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
