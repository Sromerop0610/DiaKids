import { connectDatabase } from "../src/config/database.js";
import { getModelCollections } from "../src/models/index.js";
import { seedInitialFoods } from "../src/services/foodCatalogService.js";

const { MONGODB_URI } = process.env;

if (!MONGODB_URI) {
  console.error("Falta la variable MONGODB_URI en server/.env.");
  process.exit(1);
}

let database;

try {
  database = await connectDatabase(MONGODB_URI);
  const { foods } = getModelCollections(database);
  const summary = await seedInitialFoods({ foods });

  console.log(
    `Catálogo de alimentos: ${summary.inserted} insertados, ` +
      `${summary.existing} ya existentes (${summary.total} en total).`,
  );
} catch (error) {
  console.error(`No se pudo sembrar el catálogo de alimentos: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (database) {
    await database.close();
  }
}
