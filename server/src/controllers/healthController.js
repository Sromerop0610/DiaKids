export function createHealthController(database) {
  return async function health(_request, response) {
    try {
      await database.ping();
      return response.status(200).json({ status: "ok", db: "up" });
    } catch {
      return response.status(503).json({ status: "error", db: "down" });
    }
  };
}
