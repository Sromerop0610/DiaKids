import { MongoClient } from "mongodb";
import { ensureModelIndexes } from "../models/index.js";

export async function connectDatabase(uri) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  await client.connect();
  const database = client.db();

  try {
    await ensureModelIndexes(database);
  } catch (error) {
    await client.close();
    throw error;
  }

  return {
    db: database,
    async ping() {
      await database.command({ ping: 1 });
    },
    close() {
      return client.close();
    },
  };
}
