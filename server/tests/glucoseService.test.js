import { ObjectId } from "mongodb";
import { describe, expect, it, vi } from "vitest";
import { GUARDIAN_CHILD_LINK_STATUS } from "../src/models/guardianChildLink.js";
import {
  createGlucoseRecord,
  listGlucoseRecords,
  serializeGlucoseRecord,
} from "../src/services/glucoseService.js";

const childProfileId = new ObjectId();
const childId = new ObjectId();
const guardianId = new ObjectId();
const otherUserId = new ObjectId();
const now = new Date("2026-12-14T10:00:00.000Z");
const measuredAt = new Date("2026-12-14T09:45:00.000Z");

function activeProfile(overrides = {}) {
  return {
    _id: childProfileId,
    userId: childId,
    nickname: "Lucía",
    ...overrides,
  };
}

function activeLink(overrides = {}) {
  return {
    guardianId,
    childProfileId,
    status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    ...overrides,
  };
}

function storedRecord(overrides = {}) {
  return {
    _id: new ObjectId(),
    childProfileId,
    createdBy: childId,
    value: 120,
    unit: "mg/dL",
    measuredAt,
    createdAt: now,
    ...overrides,
  };
}

function buildMocks({ profile = activeProfile(), link = null, records = [] } = {}) {
  const findCursor = {
    sort: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue(records),
  };

  return {
    childProfiles: {
      findOne: vi.fn().mockResolvedValue(profile),
    },
    guardianChildLinks: {
      findOne: vi.fn().mockResolvedValue(link),
    },
    glucoseRecords: {
      insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
      find: vi.fn().mockReturnValue(findCursor),
      findCursor,
    },
  };
}

function glucoseInput(overrides = {}) {
  return {
    childProfileId: childProfileId.toString(),
    value: 120,
    unit: "mg/dL",
    measuredAt,
    now,
    ...overrides,
  };
}

describe("createGlucoseRecord", () => {
  it("permite registrar una lectura al menor titular del perfil", async () => {
    const mocks = buildMocks();

    const record = await createGlucoseRecord({
      ...mocks,
      requesterId: childId.toString(),
      requesterRole: "nino",
      ...glucoseInput({ childProfileId: undefined }),
    });

    expect(mocks.childProfiles.findOne).toHaveBeenCalledWith({
      userId: childId,
    });
    expect(mocks.guardianChildLinks.findOne).not.toHaveBeenCalled();
    expect(record).toMatchObject({
      childProfileId,
      createdBy: childId,
      value: 120,
      unit: "mg/dL",
      measuredAt,
      createdAt: now,
    });
    expect(record._id).toBeInstanceOf(ObjectId);
    expect(mocks.glucoseRecords.insertOne).toHaveBeenCalledWith(record);
  });

  it("deduce el perfil del menor desde la cuenta e ignora un childProfileId ajeno", async () => {
    const mocks = buildMocks();

    const record = await createGlucoseRecord({
      ...mocks,
      requesterId: childId.toString(),
      requesterRole: "nino",
      ...glucoseInput({ childProfileId: new ObjectId().toString() }),
    });

    expect(mocks.childProfiles.findOne).toHaveBeenCalledWith({
      userId: childId,
    });
    expect(record.childProfileId.equals(childProfileId)).toBe(true);
  });

  it("permite registrar una lectura a un tutor con vínculo activo", async () => {
    const mocks = buildMocks({ link: activeLink() });

    const record = await createGlucoseRecord({
      ...mocks,
      requesterId: guardianId.toString(),
      requesterRole: "tutor",
      ...glucoseInput({ value: 140 }),
    });

    expect(mocks.guardianChildLinks.findOne).toHaveBeenCalledWith({
      guardianId,
      childProfileId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    });
    expect(mocks.childProfiles.findOne).toHaveBeenCalledWith({
      _id: childProfileId,
    });
    expect(record).toMatchObject({
      childProfileId,
      createdBy: guardianId,
      value: 140,
      unit: "mg/dL",
    });
    expect(mocks.glucoseRecords.insertOne).toHaveBeenCalledOnce();
  });

  it("toma el autor del usuario autenticado e ignora un createdBy ajeno", async () => {
    const mocks = buildMocks();

    const record = await createGlucoseRecord({
      ...mocks,
      requesterId: childId.toString(),
      requesterRole: "nino",
      ...glucoseInput({ createdBy: otherUserId, authorId: otherUserId }),
    });

    expect(record.createdBy.equals(childId)).toBe(true);
    expect(record.createdBy.equals(otherUserId)).toBe(false);
  });

  it("rechaza a un tutor sin vínculo activo sin guardar la lectura", async () => {
    const mocks = buildMocks({ link: null });

    await expect(
      createGlucoseRecord({
        ...mocks,
        requesterId: guardianId.toString(),
        requesterRole: "tutor",
        ...glucoseInput(),
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: "PROFILE_NOT_FOUND",
    });

    expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza a un menor sin perfil propio sin guardar la lectura", async () => {
    const mocks = buildMocks({ profile: null });

    await expect(
      createGlucoseRecord({
        ...mocks,
        requesterId: otherUserId.toString(),
        requesterRole: "nino",
        ...glucoseInput({ childProfileId: undefined }),
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: "PROFILE_NOT_FOUND",
    });

    expect(mocks.childProfiles.findOne).toHaveBeenCalledWith({
      userId: otherUserId,
    });
    expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza a un tutor con un childProfileId mal formado antes de consultar MongoDB", async () => {
    const mocks = buildMocks();

    await expect(
      createGlucoseRecord({
        ...mocks,
        requesterId: guardianId.toString(),
        requesterRole: "tutor",
        ...glucoseInput({ childProfileId: "no-es-un-id" }),
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "INVALID_GLUCOSE_RECORD",
    });

    expect(mocks.guardianChildLinks.findOne).not.toHaveBeenCalled();
    expect(mocks.childProfiles.findOne).not.toHaveBeenCalled();
    expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza a un tutor sin childProfileId antes de consultar MongoDB", async () => {
    const mocks = buildMocks();

    for (const childProfileId of [undefined, null, "", " "]) {
      await expect(
        createGlucoseRecord({
          ...mocks,
          requesterId: guardianId.toString(),
          requesterRole: "tutor",
          ...glucoseInput({ childProfileId }),
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      });
    }

    expect(mocks.guardianChildLinks.findOne).not.toHaveBeenCalled();
    expect(mocks.childProfiles.findOne).not.toHaveBeenCalled();
    expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza un rol no admitido antes de consultar MongoDB", async () => {
    const mocks = buildMocks();

    await expect(
      createGlucoseRecord({
        ...mocks,
        requesterId: otherUserId.toString(),
        requesterRole: "admin",
        ...glucoseInput(),
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "NOT_AUTHORIZED",
    });

    expect(mocks.guardianChildLinks.findOne).not.toHaveBeenCalled();
    expect(mocks.childProfiles.findOne).not.toHaveBeenCalled();
    expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
  });

  it("acepta una fecha ISO 8601 y la guarda como Date", async () => {
    const mocks = buildMocks();

    const record = await createGlucoseRecord({
      ...mocks,
      requesterId: childId.toString(),
      requesterRole: "nino",
      ...glucoseInput({ measuredAt: "2026-12-14T09:45:00.000Z" }),
    });

    expect(record.measuredAt).toBeInstanceOf(Date);
    expect(record.measuredAt.toISOString()).toBe("2026-12-14T09:45:00.000Z");
    expect(mocks.glucoseRecords.insertOne).toHaveBeenCalledWith(record);
  });

  it("rechaza valores vacíos, booleanos, cadenas y no finitos", async () => {
    const invalidValues = [
      undefined,
      null,
      "",
      " ",
      "120",
      true,
      false,
      [],
      {},
      Number.NaN,
      Infinity,
      -Infinity,
      0,
      -5,
    ];

    for (const value of invalidValues) {
      const mocks = buildMocks();

      await expect(
        createGlucoseRecord({
          ...mocks,
          requesterId: childId.toString(),
          requesterRole: "nino",
          ...glucoseInput({ value }),
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      });

      expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
    }
  });

  it("rechaza una unidad ausente o no admitida", async () => {
    for (const unit of [undefined, null, "", "g/L", "MG/DL", "mmol/L", 120]) {
      const mocks = buildMocks();

      await expect(
        createGlucoseRecord({
          ...mocks,
          requesterId: childId.toString(),
          requesterRole: "nino",
          ...glucoseInput({ unit }),
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      });

      expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
    }
  });

  it("rechaza una fecha ausente o no válida", async () => {
    const invalidDates = [
      undefined,
      null,
      "",
      "2026-12-14",
      "2026-12-14T09:45:00",
      "120",
      new Date("fecha-inválida"),
      123,
    ];

    for (const date of invalidDates) {
      const mocks = buildMocks();

      await expect(
        createGlucoseRecord({
          ...mocks,
          requesterId: childId.toString(),
          requesterRole: "nino",
          ...glucoseInput({ measuredAt: date }),
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      });

      expect(mocks.glucoseRecords.insertOne).not.toHaveBeenCalled();
    }
  });

  it("propaga los fallos de MongoDB sin devolver una lectura guardada", async () => {
    const mocks = buildMocks();
    const databaseError = new Error("MongoDB no disponible");
    mocks.glucoseRecords.insertOne.mockRejectedValue(databaseError);

    await expect(
      createGlucoseRecord({
        ...mocks,
        requesterId: childId.toString(),
        requesterRole: "nino",
        ...glucoseInput(),
      }),
    ).rejects.toBe(databaseError);
  });
});

describe("serializeGlucoseRecord", () => {
  it("convierte los ObjectId a cadenas y conserva el valor y las fechas", () => {
    const record = {
      _id: new ObjectId(),
      childProfileId,
      createdBy: childId,
      value: 120,
      unit: "mg/dL",
      measuredAt,
      createdAt: now,
    };

    expect(serializeGlucoseRecord(record)).toEqual({
      id: record._id.toString(),
      childProfileId: childProfileId.toString(),
      createdBy: childId.toString(),
      value: 120,
      unit: "mg/dL",
      measuredAt,
      createdAt: now,
    });
  });
});

describe("listGlucoseRecords", () => {
  it("devuelve las lecturas del menor titular ordenadas por fecha descendente", async () => {
    const records = [
      storedRecord({ value: 140 }),
      storedRecord({ value: 110 }),
    ];
    const mocks = buildMocks({ records });

    const result = await listGlucoseRecords({
      ...mocks,
      requesterId: childId.toString(),
      requesterRole: "nino",
    });

    expect(mocks.childProfiles.findOne).toHaveBeenCalledWith({
      userId: childId,
    });
    expect(mocks.guardianChildLinks.findOne).not.toHaveBeenCalled();
    expect(mocks.glucoseRecords.find).toHaveBeenCalledWith({ childProfileId });
    expect(mocks.glucoseRecords.findCursor.sort).toHaveBeenCalledWith({
      measuredAt: -1,
    });
    expect(result).toEqual(records);
  });

  it("ignora el childProfileId ajeno enviado por el menor y lista las suyas", async () => {
    const mocks = buildMocks({ records: [storedRecord()] });

    const result = await listGlucoseRecords({
      ...mocks,
      requesterId: childId.toString(),
      requesterRole: "nino",
      childProfileId: new ObjectId().toString(),
    });

    expect(mocks.glucoseRecords.find).toHaveBeenCalledWith({ childProfileId });
    expect(result).toHaveLength(1);
  });

  it("devuelve las lecturas a un tutor con vínculo activo", async () => {
    const mocks = buildMocks({
      link: activeLink(),
      records: [storedRecord({ createdBy: guardianId })],
    });

    const result = await listGlucoseRecords({
      ...mocks,
      requesterId: guardianId.toString(),
      requesterRole: "tutor",
      childProfileId: childProfileId.toString(),
    });

    expect(mocks.guardianChildLinks.findOne).toHaveBeenCalledWith({
      guardianId,
      childProfileId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    });
    expect(mocks.glucoseRecords.find).toHaveBeenCalledWith({ childProfileId });
    expect(result).toHaveLength(1);
  });

  it("rechaza a un tutor sin vínculo activo sin consultar las lecturas", async () => {
    const mocks = buildMocks({ link: null });

    await expect(
      listGlucoseRecords({
        ...mocks,
        requesterId: guardianId.toString(),
        requesterRole: "tutor",
        childProfileId: childProfileId.toString(),
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: "PROFILE_NOT_FOUND",
    });

    expect(mocks.glucoseRecords.find).not.toHaveBeenCalled();
  });

  it("rechaza a un tutor sin childProfileId o con formato inválido sin consultar MongoDB", async () => {
    const mocks = buildMocks();

    for (const invalidChildProfileId of [undefined, null, "", "no-es-un-id"]) {
      await expect(
        listGlucoseRecords({
          ...mocks,
          requesterId: guardianId.toString(),
          requesterRole: "tutor",
          childProfileId: invalidChildProfileId,
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      });
    }

    expect(mocks.guardianChildLinks.findOne).not.toHaveBeenCalled();
    expect(mocks.childProfiles.findOne).not.toHaveBeenCalled();
    expect(mocks.glucoseRecords.find).not.toHaveBeenCalled();
  });

  it("rechaza a un menor sin perfil propio sin consultar las lecturas", async () => {
    const mocks = buildMocks({ profile: null });

    await expect(
      listGlucoseRecords({
        ...mocks,
        requesterId: otherUserId.toString(),
        requesterRole: "nino",
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: "PROFILE_NOT_FOUND",
    });

    expect(mocks.glucoseRecords.find).not.toHaveBeenCalled();
  });

  it("rechaza un rol no admitido antes de consultar MongoDB", async () => {
    const mocks = buildMocks();

    await expect(
      listGlucoseRecords({
        ...mocks,
        requesterId: otherUserId.toString(),
        requesterRole: "admin",
        childProfileId: childProfileId.toString(),
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "NOT_AUTHORIZED",
    });

    expect(mocks.guardianChildLinks.findOne).not.toHaveBeenCalled();
    expect(mocks.childProfiles.findOne).not.toHaveBeenCalled();
    expect(mocks.glucoseRecords.find).not.toHaveBeenCalled();
  });
});
