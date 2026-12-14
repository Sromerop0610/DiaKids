import { ObjectId } from "mongodb";
import { buildGlucoseRecord } from "../models/glucoseRecord.js";
import { getChildProfile } from "./profileService.js";

export class GlucoseServiceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "GlucoseServiceError";
    this.status = status;
    this.code = code;
  }
}

function toObjectId(value) {
  if (value instanceof ObjectId) {
    return value;
  }

  if (typeof value === "string" && /^[a-f\d]{24}$/i.test(value)) {
    return new ObjectId(value);
  }

  return null;
}

export async function createGlucoseRecord({
  childProfiles,
  guardianChildLinks,
  glucoseRecords,
  requesterId,
  requesterRole,
  childProfileId,
  value,
  unit,
  measuredAt,
  now = new Date(),
}) {
  // Reutiliza la autorización de perfiles: menor titular o tutor con vínculo activo.
  const profile = await getChildProfile({
    childProfiles,
    guardianChildLinks,
    requesterId,
    requesterRole,
    profileId: childProfileId,
  });

  // El autor sale del usuario autenticado, nunca de un `createdBy` del cliente.
  const authorId = toObjectId(requesterId);

  if (!authorId) {
    throw new GlucoseServiceError(403, "NOT_AUTHORIZED", "No autorizado");
  }

  let record;

  try {
    record = buildGlucoseRecord({
      childProfileId: profile._id,
      createdBy: authorId,
      value,
      unit,
      measuredAt,
      now,
    });
  } catch (error) {
    throw new GlucoseServiceError(
      400,
      "INVALID_GLUCOSE_RECORD",
      error.message,
    );
  }

  await glucoseRecords.insertOne(record);

  return record;
}
