import { MongoClient } from "mongodb";

export async function connectDatabase(uri) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  await client.connect();
  const database = client.db();

  return {
    async ping() {
      await database.command({ ping: 1 });
    },
    close() {
      return client.close();
    },
  };
}
