import { MongoClient } from "mongodb";

export async function connectDatabase(uri) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  await client.connect();
  const database = client.db();
  const users = database.collection("users");

  await users.createIndex({ username: 1 }, { unique: true });
  await users.createIndex(
    { email: 1 },
    { unique: true, partialFilterExpression: { email: { $type: "string" } } },
  );

  return {
    db: database,
    users,
    async ping() {
      await database.command({ ping: 1 });
    },
    close() {
      return client.close();
    },
  };
}
