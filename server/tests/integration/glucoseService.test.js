import { ObjectId } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectDatabase } from "../../src/config/database.js";
import { getModelCollections } from "../../src/models/index.js";
import { GUARDIAN_CHILD_LINK_STATUS } from "../../src/models/guardianChildLink.js";
import { createGlucoseRecord } from "../../src/services/glucoseService.js";

const TEST_URI = process.env.MONGODB_URI_TEST;
const integrationDescribe = TEST_URI ? describe : describe.skip;

let database;
let collections;

async function createLinkedProfile({ userId }) {
  const profileId = new ObjectId();
  const now = new Date("2026-12-14T10:00:00.000Z");

  await collections.childProfiles.insertOne({
    _id: profileId,
    userId,
    nickname: "Lucía",
    createdBy: new ObjectId(),
    createdAt: now,
    updatedAt: now,
  });

  return profileId;
}

integrationDescribe("servicio de lecturas de glucosa con MongoDB real", () => {
  beforeAll(async () => {
    const base = new URL(TEST_URI);
    const baseName = base.pathname.slice(1) || "diakids";
    base.pathname = `/${baseName}_${Date.now()}_${Math.random()
      .toString(16)
      .slice(2)}`;

    database = await connectDatabase(base.toString());
    collections = getModelCollections(database);
  }, 20000);

  afterAll(async () => {
    if (database) {
      await database.db.dropDatabase();
      await database.close();
    }
  });

  it("persiste la lectura del menor titular y del tutor vinculado", async () => {
    const childId = new ObjectId();
    const guardianId = new ObjectId();
    const profileId = await createLinkedProfile({ userId: childId });
    const now = new Date("2026-12-14T10:00:00.000Z");
    const measuredAt = new Date("2026-12-14T09:45:00.000Z");

    await collections.guardianChildLinks.insertOne({
      guardianId,
      childProfileId: profileId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
      createdAt: now,
      updatedAt: now,
      revokedAt: null,
    });

    const childRecord = await createGlucoseRecord({
      ...collections,
      requesterId: childId.toString(),
      requesterRole: "nino",
      childProfileId: profileId.toString(),
      value: 120,
      unit: "mg/dL",
      measuredAt,
      now,
    });

    const guardianRecord = await createGlucoseRecord({
      ...collections,
      requesterId: guardianId.toString(),
      requesterRole: "tutor",
      childProfileId: profileId.toString(),
      value: 6.7,
      unit: "mmol/L",
      measuredAt,
      now,
    });

    const storedChildRecord = await collections.glucoseRecords.findOne({
      _id: childRecord._id,
    });
    const storedGuardianRecord = await collections.glucoseRecords.findOne({
      _id: guardianRecord._id,
    });

    expect(storedChildRecord).toMatchObject({
      childProfileId: profileId,
      createdBy: childId,
      value: 120,
      unit: "mg/dL",
      measuredAt,
      createdAt: now,
    });
    expect(storedGuardianRecord).toMatchObject({
      childProfileId: profileId,
      createdBy: guardianId,
      value: 6.7,
      unit: "mmol/L",
      measuredAt,
      createdAt: now,
    });
  }, 20000);

  it("no persiste lecturas de usuarios sin perfil titular o vínculo activo", async () => {
    const childId = new ObjectId();
    const otherChildId = new ObjectId();
    const guardianId = new ObjectId();
    const profileId = await createLinkedProfile({ userId: childId });
    const now = new Date("2026-12-14T10:00:00.000Z");
    const measuredAt = new Date("2026-12-14T09:45:00.000Z");

    const before = await collections.glucoseRecords.countDocuments({
      childProfileId: profileId,
    });

    await expect(
      createGlucoseRecord({
        ...collections,
        requesterId: otherChildId.toString(),
        requesterRole: "nino",
        childProfileId: profileId.toString(),
        value: 120,
        unit: "mg/dL",
        measuredAt,
        now,
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: "PROFILE_NOT_FOUND",
    });

    await expect(
      createGlucoseRecord({
        ...collections,
        requesterId: guardianId.toString(),
        requesterRole: "tutor",
        childProfileId: profileId.toString(),
        value: 120,
        unit: "mg/dL",
        measuredAt,
        now,
      }),
    ).rejects.toMatchObject({
      status: 404,
      code: "PROFILE_NOT_FOUND",
    });

    const after = await collections.glucoseRecords.countDocuments({
      childProfileId: profileId,
    });

    expect(after).toBe(before);
  }, 20000);

  it("no persiste una lectura si el valor, la unidad o la fecha no son válidos", async () => {
    const childId = new ObjectId();
    const profileId = await createLinkedProfile({ userId: childId });
    const now = new Date("2026-12-14T10:00:00.000Z");
    const measuredAt = new Date("2026-12-14T09:45:00.000Z");
    const before = await collections.glucoseRecords.countDocuments({
      childProfileId: profileId,
    });

    const invalidInputs = [
      { value: null, unit: "mg/dL", measuredAt },
      { value: "120", unit: "mg/dL", measuredAt },
      { value: true, unit: "mg/dL", measuredAt },
      { value: 120, unit: "g/L", measuredAt },
      { value: 120, unit: "mg/dL", measuredAt: new Date("fecha-inválida") },
    ];

    for (const input of invalidInputs) {
      await expect(
        createGlucoseRecord({
          ...collections,
          requesterId: childId.toString(),
          requesterRole: "nino",
          childProfileId: profileId.toString(),
          ...input,
          now,
        }),
      ).rejects.toMatchObject({
        status: 400,
        code: "INVALID_GLUCOSE_RECORD",
      });
    }

    const after = await collections.glucoseRecords.countDocuments({
      childProfileId: profileId,
    });

    expect(after).toBe(before);
  }, 20000);
});
