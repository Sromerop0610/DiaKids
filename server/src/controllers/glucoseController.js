import { getModelCollections } from "../models/index.js";
import {
  createGlucoseRecord,
  serializeGlucoseRecord,
} from "../services/glucoseService.js";

export function createGlucoseController(database) {
  return {
    async create(request, response, next) {
      try {
        const collections = getModelCollections(database);
        const record = await createGlucoseRecord({
          ...collections,
          requesterId: request.user.id,
          requesterRole: request.user.role,
          childProfileId: request.body?.childProfileId,
          value: request.body?.value,
          unit: request.body?.unit,
          measuredAt: request.body?.measuredAt,
        });

        return response.status(201).json({
          status: "ok",
          record: serializeGlucoseRecord(record),
        });
      } catch (error) {
        return next(error);
      }
    },
  };
}
