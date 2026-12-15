import { ObjectId } from "mongodb";
import { buildGlucoseRecord } from "../models/glucoseRecord.js";
import {
  getChildProfile,
  getOwnChildProfile,
} from "./profileService.js";

const CHILD_ROLE = "nino";
const GUARDIAN_ROLE = "tutor";

const ISO_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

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

function normalizeMeasuredAt(value) {
  if (value instanceof Date) {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  const candidate = value.trim();

  if (!ISO_DATE_TIME_PATTERN.test(candidate)) {
    return value;
  }

  return new Date(candidate);
}

export function serializeGlucoseRecord(record) {
  return {
    id: record._id.toString(),
    childProfileId: record.childProfileId.toString(),
    createdBy: record.createdBy.toString(),
    value: record.value,
    unit: record.unit,
    measuredAt: record.measuredAt,
    createdAt: record.createdAt,
  };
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
  let profile;

  if (requesterRole === CHILD_ROLE) {
    // El perfil del menor se deduce de su cuenta; no se acepta uno del cliente.
    profile = await getOwnChildProfile({
      childProfiles,
      childUserId: requesterId,
    });
  } else if (requesterRole === GUARDIAN_ROLE) {
    const profileId = toObjectId(childProfileId);

    if (!profileId) {
      throw new GlucoseServiceError(
        400,
        "INVALID_GLUCOSE_RECORD",
        "childProfileId no es válido.",
      );
    }

    // Reutiliza la autorización de perfiles: tutor con vínculo activo.
    profile = await getChildProfile({
      childProfiles,
      guardianChildLinks,
      requesterId,
      requesterRole,
      profileId,
    });
  } else {
    throw new GlucoseServiceError(403, "NOT_AUTHORIZED", "No autorizado");
  }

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
      measuredAt: normalizeMeasuredAt(measuredAt),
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
