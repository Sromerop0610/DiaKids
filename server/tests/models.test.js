import { ObjectId } from "mongodb";
import { describe, expect, it, vi } from "vitest";
import {
  CHILD_PROFILE_COLLECTION,
  CHILD_PROFILE_NICKNAME_MAX_LENGTH,
  buildPendingChildProfile,
  childProfileIndexes,
  normalizeNickname,
} from "../src/models/childProfile.js";
import {
  GLUCOSE_RECORD_COLLECTION,
  GLUCOSE_UNIT_VALUES,
  buildGlucoseRecord,
  glucoseRecordIndexes,
} from "../src/models/glucoseRecord.js";
import {
  GUARDIAN_CHILD_LINK_COLLECTION,
  GUARDIAN_CHILD_LINK_STATUS,
  buildGuardianChildLink,
  guardianChildLinkIndexes,
} from "../src/models/guardianChildLink.js";
import {
  LINK_CODE_LENGTH,
  LINK_CODE_TTL_MS,
  LINK_INVITATION_COLLECTION,
  buildLinkInvitation,
  linkInvitationIndexes,
} from "../src/models/linkInvitation.js";
import { MODEL_COLLECTIONS, ensureModelIndexes } from "../src/models/index.js";

describe("modelos de perfiles infantiles", () => {
  it("usa los nombres de colección acordados", () => {
    expect(CHILD_PROFILE_COLLECTION).toBe("childProfiles");
    expect(LINK_INVITATION_COLLECTION).toBe("linkInvitations");
    expect(GUARDIAN_CHILD_LINK_COLLECTION).toBe("guardianChildLinks");
    expect(GLUCOSE_RECORD_COLLECTION).toBe("glucoseRecords");
  });

  it("define el índice único parcial que permite perfiles pendientes", () => {
    const index = childProfileIndexes.find(
      ({ name }) => name === "uniq_child_profile_user",
    );

    expect(index).toBeDefined();
    expect(index.unique).toBe(true);
    expect(index.partialFilterExpression).toEqual({
      userId: { $type: "objectId" },
    });
  });

  it("normaliza el apodo y rechaza valores no válidos", () => {
    expect(normalizeNickname("  Lucía   María  ")).toBe("Lucía María");
    expect(normalizeNickname("")).toBeNull();
    expect(normalizeNickname("   ")).toBeNull();
    expect(
      normalizeNickname("a".repeat(CHILD_PROFILE_NICKNAME_MAX_LENGTH + 1)),
    ).toBeNull();
    expect(normalizeNickname("Lucía\nMaría")).toBeNull();
    expect(normalizeNickname(42)).toBeNull();
  });

  it("crea un perfil pendiente sin userId", () => {
    const createdBy = new ObjectId();
    const now = new Date("2026-12-11T10:00:00.000Z");

    const profile = buildPendingChildProfile({
      nickname: "  Lucía  ",
      createdBy,
      now,
    });

    expect(profile).toMatchObject({
      nickname: "Lucía",
      createdBy,
      createdAt: now,
      updatedAt: now,
    });
    expect(profile).not.toHaveProperty("userId");
  });

  it("rechaza un apodo vacío y un creador que no sea ObjectId", () => {
    expect(() =>
      buildPendingChildProfile({ nickname: " ", createdBy: new ObjectId() }),
    ).toThrow(TypeError);
    expect(() =>
      buildPendingChildProfile({ nickname: "Lucía", createdBy: "tutor" }),
    ).toThrow(TypeError);
  });
});

describe("modelos de lecturas de glucosa", () => {
  it("define el índice compuesto por perfil y fecha descendente", () => {
    expect(glucoseRecordIndexes).toEqual([
      expect.objectContaining({
        key: { childProfileId: 1, measuredAt: -1 },
        name: "glucose_records_by_profile_measured_at",
      }),
    ]);
  });

  it("admite las unidades de medida previstas", () => {
    expect(GLUCOSE_UNIT_VALUES).toEqual(["mg/dL", "mmol/L"]);
  });

  it("crea la lectura con identificador, referencias, valor y fecha", () => {
    const childProfileId = new ObjectId();
    const createdBy = new ObjectId();
    const measuredAt = new Date("2026-12-14T09:30:00.000Z");
    const now = new Date("2026-12-14T09:31:00.000Z");

    const record = buildGlucoseRecord({
      childProfileId,
      createdBy,
      value: 120,
      unit: "mg/dL",
      measuredAt,
      now,
    });

    expect(record._id).toBeInstanceOf(ObjectId);
    expect(record).toMatchObject({
      childProfileId,
      createdBy,
      value: 120,
      unit: "mg/dL",
      measuredAt,
      createdAt: now,
    });
  });

  it("rechaza valores vacíos, no numéricos o no positivos", () => {
    const base = {
      childProfileId: new ObjectId(),
      createdBy: new ObjectId(),
      unit: "mg/dL",
      measuredAt: new Date("2026-12-14T09:30:00.000Z"),
    };

    for (const value of [undefined, null, "120", Number.NaN, Infinity, 0, -1]) {
      expect(() => buildGlucoseRecord({ ...base, value })).toThrow(TypeError);
    }
  });

  it("rechaza una unidad ausente o no admitida", () => {
    const base = {
      childProfileId: new ObjectId(),
      createdBy: new ObjectId(),
      value: 120,
      measuredAt: new Date("2026-12-14T09:30:00.000Z"),
    };

    for (const unit of [undefined, "", "g/L"]) {
      expect(() => buildGlucoseRecord({ ...base, unit })).toThrow(TypeError);
    }
  });

  it("rechaza una fecha no válida y referencias que no sean ObjectId", () => {
    const base = {
      childProfileId: new ObjectId(),
      createdBy: new ObjectId(),
      value: 6.7,
      unit: "mmol/L",
      measuredAt: new Date("2026-12-14T09:30:00.000Z"),
    };

    expect(() =>
      buildGlucoseRecord({ ...base, measuredAt: new Date("no-es-fecha") }),
    ).toThrow(TypeError);
    expect(() =>
      buildGlucoseRecord({ ...base, childProfileId: "menor" }),
    ).toThrow(TypeError);
    expect(() => buildGlucoseRecord({ ...base, createdBy: "tutor" })).toThrow(
      TypeError,
    );
  });
});

describe("modelos de invitaciones de vinculación", () => {
  it("define índices de token único, caducidad TTL y perfil", () => {
    expect(linkInvitationIndexes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "uniq_link_invitation_token",
          unique: true,
        }),
        expect.objectContaining({
          name: "link_invitation_ttl",
          expireAfterSeconds: 0,
        }),
        expect.objectContaining({ name: "link_invitations_by_profile" }),
      ]),
    );
  });

  it("configura un código de 8 caracteres y 15 minutos", () => {
    expect(LINK_CODE_LENGTH).toBe(8);
    expect(LINK_CODE_TTL_MS).toBe(15 * 60 * 1000);
  });

  it("crea la invitación con hash, caducidad y uso pendiente", () => {
    const childProfileId = new ObjectId();
    const createdBy = new ObjectId();
    const now = new Date("2026-12-11T10:00:00.000Z");
    const tokenHash = "a".repeat(64);

    const invitation = buildLinkInvitation({
      childProfileId,
      tokenHash,
      createdBy,
      now,
    });

    expect(invitation).toMatchObject({
      childProfileId,
      tokenHash,
      usedAt: null,
      usedBy: null,
      createdBy,
      createdAt: now,
    });
    expect(invitation.expiresAt.toISOString()).toBe("2026-12-11T10:15:00.000Z");
    expect(invitation).not.toHaveProperty("code");
  });

  it("rechaza un hash vacío y una caducidad no válida", () => {
    const base = {
      childProfileId: new ObjectId(),
      createdBy: new ObjectId(),
    };

    expect(() => buildLinkInvitation({ ...base, tokenHash: " " })).toThrow(
      TypeError,
    );
    expect(() =>
      buildLinkInvitation({ ...base, tokenHash: "a".repeat(64), ttlMs: 0 }),
    ).toThrow(TypeError);
  });
});

describe("modelos de vínculos tutor-menor", () => {
  it("define un índice único por pareja tutor-perfil", () => {
    const index = guardianChildLinkIndexes.find(
      ({ name }) => name === "uniq_guardian_child_link",
    );

    expect(index).toBeDefined();
    expect(index.unique).toBe(true);
    expect(index.key).toEqual({ guardianId: 1, childProfileId: 1 });
  });

  it("crea un vínculo activo sin fecha de revocación", () => {
    const guardianId = new ObjectId();
    const childProfileId = new ObjectId();
    const now = new Date("2026-12-11T10:00:00.000Z");

    const link = buildGuardianChildLink({ guardianId, childProfileId, now });

    expect(link).toMatchObject({
      guardianId,
      childProfileId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
      revokedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  });
});

describe("ensureModelIndexes", () => {
  it("crea los índices de todas las colecciones del modelo", async () => {
    const collections = new Map();
    const database = {
      collection: vi.fn((name) => {
        if (!collections.has(name)) {
          collections.set(name, {
            createIndexes: vi.fn().mockResolvedValue([]),
          });
        }

        return collections.get(name);
      }),
    };

    await ensureModelIndexes(database);

    expect(MODEL_COLLECTIONS).toHaveLength(4);

    for (const { name, indexes } of MODEL_COLLECTIONS) {
      expect(database.collection).toHaveBeenCalledWith(name);
      expect(collections.get(name).createIndexes).toHaveBeenCalledWith(indexes);
    }
  });

  it("rechaza un objeto que no es una base de datos", async () => {
    await expect(ensureModelIndexes({})).rejects.toThrow(TypeError);
  });
});
