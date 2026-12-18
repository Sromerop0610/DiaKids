import { createApp } from "./app.js";
import { connectDatabase } from "./config/database.js";

const { MONGODB_URI, PORT = "3000", JWT_SECRET, LINK_CODE_SECRET } = process.env;

if (!MONGODB_URI) {
  console.error("Falta la variable MONGODB_URI en server/.env.");
  process.exit(1);
}

if (!JWT_SECRET) {
  console.error("Falta la variable JWT_SECRET en server/.env.");
  process.exit(1);
}

if (!LINK_CODE_SECRET) {
  console.error("Falta la variable LINK_CODE_SECRET en server/.env.");
  process.exit(1);
}

try {
  const database = await connectDatabase(MONGODB_URI);
  const app = createApp(database);
  const port = Number(PORT);
  const server = app.listen(port, "127.0.0.1", () => {
    console.log(`Servidor conectado a MongoDB y escuchando en el puerto ${port}.`);
  });

  async function shutdown() {
    server.close(async () => {
      await database.close();
      process.exit(0);
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
} catch (error) {
  console.error(`No se pudo conectar a MongoDB: ${error.message}`);
  process.exit(1);
}
