import { ObjectId } from "mongodb";

export const GLUCOSE_RECORD_COLLECTION = "glucoseRecords";

// La unidad acordada para el proyecto es mg/dL (la habitual en España).
export const GLUCOSE_UNITS = Object.freeze({
  MG_DL: "mg/dL",
});

export const GLUCOSE_UNIT_VALUES = Object.freeze(Object.values(GLUCOSE_UNITS));

export const glucoseRecordIndexes = [
  {
    // Las lecturas de un menor se consultan por perfil y se ordenan por fecha.
    // El mismo índice cubre la igualdad por perfil y el orden descendente.
    key: { childProfileId: 1, measuredAt: -1 },
    name: "glucose_records_by_profile_measured_at",
  },
];

export function isValidGlucoseValue(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function buildGlucoseRecord({
  childProfileId,
  createdBy,
  value,
  unit,
  measuredAt,
  now = new Date(),
}) {
  if (!(childProfileId instanceof ObjectId)) {
    throw new TypeError("childProfileId debe ser un ObjectId.");
  }

  if (!(createdBy instanceof ObjectId)) {
    throw new TypeError("createdBy debe ser un ObjectId.");
  }

  if (!isValidGlucoseValue(value)) {
    throw new TypeError("value debe ser un número positivo.");
  }

  if (!GLUCOSE_UNIT_VALUES.includes(unit)) {
    throw new TypeError(
      `unit debe ser una de las unidades admitidas: ${GLUCOSE_UNIT_VALUES.join(", ")}.`,
    );
  }

  if (!(measuredAt instanceof Date) || Number.isNaN(measuredAt.getTime())) {
    throw new TypeError("measuredAt debe ser una fecha válida.");
  }

  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError("now debe ser una fecha válida.");
  }

  return {
    // El identificador se genera en el servidor y nunca se toma del cliente.
    _id: new ObjectId(),
    childProfileId,
    createdBy,
    value,
    unit,
    measuredAt,
    createdAt: now,
  };
}
