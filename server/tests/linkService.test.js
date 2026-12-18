import { ObjectId } from "mongodb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GUARDIAN_CHILD_LINK_STATUS } from "../src/models/guardianChildLink.js";
import {
  LINK_CODE_ALPHABET,
  LINK_CODE_LENGTH,
  LINK_CODE_TTL_MS,
} from "../src/models/linkInvitation.js";
import {
  LinkServiceError,
  createChildProfileInvitation,
  generateLinkCode,
  hashLinkCode,
  normalizeLinkCode,
  redeemLinkInvitation,
} from "../src/services/linkService.js";

const TEST_SECRET = "test-link-code-secret-1234567890";
const previousSecret = process.env.LINK_CODE_SECRET;

beforeEach(() => {
  process.env.LINK_CODE_SECRET = TEST_SECRET;
});

afterEach(() => {
  if (previousSecret === undefined) {
    delete process.env.LINK_CODE_SECRET;
  } else {
    process.env.LINK_CODE_SECRET = previousSecret;
  }
});

describe("código de vinculación", () => {
  it("genera códigos de la longitud y el alfabeto acordados", () => {
    for (let index = 0; index < 100; index += 1) {
      const code = generateLinkCode();

      expect(code).toHaveLength(LINK_CODE_LENGTH);

      for (const character of code) {
        expect(LINK_CODE_ALPHABET.includes(character)).toBe(true);
      }
    }
  });

  it("normaliza mayúsculas, espacios y guiones", () => {
    expect(normalizeLinkCode(" abcd-2345 ")).toBe("ABCD2345");
    expect(normalizeLinkCode("abcd 2345")).toBe("ABCD2345");
    expect(normalizeLinkCode("ABCD234")).toBeNull();
    expect(normalizeLinkCode("ABCD234I")).toBeNull();
    expect(normalizeLinkCode(1234)).toBeNull();
  });

  it("genera hashes deterministas y distintos", () => {
    const first = hashLinkCode("ABCD2345");
    const second = hashLinkCode("abcd-2345");
    const different = hashLinkCode("ABCD2346");

    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(first).toBe(second);
    expect(first).not.toBe(different);
  });

  it("rechaza el hash si falta el secreto de configuración", () => {
    delete process.env.LINK_CODE_SECRET;

    expect(() => hashLinkCode("ABCD2345")).toThrow(LinkServiceError);
  });
});

describe("createChildProfileInvitation", () => {
  const guardianId = new ObjectId();
  const now = new Date("2026-12-11T10:00:00.000Z");

  function buildMocks({
    user = { _id: guardianId, role: "tutor" },
    profileInsertError,
  } = {}) {
    const linkInvitations = {
      insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
      deleteOne: vi.fn().mockResolvedValue({ deletedCount: 1 }),
    };
    const childProfiles = {
      insertOne: profileInsertError
        ? vi.fn().mockRejectedValue(profileInsertError)
        : vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
    };
    const users = {
      findOne: vi.fn().mockResolvedValue(user),
    };

    return { users, childProfiles, linkInvitations };
  }

  it("crea el perfil pendiente y la invitación para un tutor", async () => {
    const mocks = buildMocks();

    const result = await createChildProfileInvitation({
      ...mocks,
      guardianId: guardianId.toString(),
      nickname: "  Lucía  ",
      now,
    });

    expect(mocks.users.findOne).toHaveBeenCalledWith({
      _id: guardianId,
      role: "tutor",
    });
    expect(result.profile).toMatchObject({
      _id: expect.any(ObjectId),
      nickname: "Lucía",
      createdBy: guardianId,
      createdAt: now,
      updatedAt: now,
    });
    expect(result.profile).not.toHaveProperty("userId");
    expect(result.code).toHaveLength(LINK_CODE_LENGTH);
    expect(normalizeLinkCode(result.code)).toBe(result.code);
    expect(result.expiresAt.getTime()).toBe(now.getTime() + LINK_CODE_TTL_MS);

    expect(mocks.linkInvitations.insertOne).toHaveBeenCalledOnce();

    const invitation = mocks.linkInvitations.insertOne.mock.calls[0][0];

    expect(invitation).toMatchObject({
      _id: expect.any(ObjectId),
      childProfileId: result.profile._id,
      createdBy: guardianId,
      expiresAt: result.expiresAt,
      usedAt: null,
      usedBy: null,
      createdAt: now,
    });
    expect(invitation.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(invitation.tokenHash).not.toBe(result.code);
    expect(mocks.childProfiles.insertOne).toHaveBeenCalledWith(result.profile);
  });

  it("rechaza a un usuario que no es tutor sin escribir en la base", async () => {
    const mocks = buildMocks({
      user: { _id: guardianId, role: "nino" },
    });

    await expect(
      createChildProfileInvitation({
        ...mocks,
        guardianId,
        nickname: "Lucía",
        now,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "NOT_AUTHORIZED",
    });

    expect(mocks.linkInvitations.insertOne).not.toHaveBeenCalled();
    expect(mocks.childProfiles.insertOne).not.toHaveBeenCalled();
  });

  it("rechaza un apodo no válido sin crear la invitación", async () => {
    const mocks = buildMocks();

    await expect(
      createChildProfileInvitation({
        ...mocks,
        guardianId,
        nickname: " ",
        now,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "INVALID_CHILD_PROFILE",
    });

    expect(mocks.linkInvitations.insertOne).not.toHaveBeenCalled();
    expect(mocks.childProfiles.insertOne).not.toHaveBeenCalled();
  });

  it("elimina la invitación si falla la creación del perfil", async () => {
    const mocks = buildMocks({
      profileInsertError: new Error("fallo al insertar perfil"),
    });

    await expect(
      createChildProfileInvitation({
        ...mocks,
        guardianId,
        nickname: "Lucía",
        now,
      }),
    ).rejects.toThrow("fallo al insertar perfil");

    expect(mocks.linkInvitations.deleteOne).toHaveBeenCalledWith({
      _id: expect.any(ObjectId),
    });
  });

  it("reintenta si el hash del código ya existe", async () => {
    const duplicate = Object.assign(new Error("duplicate"), { code: 11000 });
    const mocks = buildMocks();

    mocks.linkInvitations.insertOne
      .mockRejectedValueOnce(duplicate)
      .mockResolvedValueOnce({ insertedId: new ObjectId() });

    const result = await createChildProfileInvitation({
      ...mocks,
      guardianId,
      nickname: "Lucía",
      now,
    });

    expect(mocks.linkInvitations.insertOne).toHaveBeenCalledTimes(2);
    expect(result.code).toHaveLength(LINK_CODE_LENGTH);
    expect(mocks.childProfiles.insertOne).toHaveBeenCalledOnce();
  });
});

describe("redeemLinkInvitation", () => {
  const childUserId = new ObjectId();
  const guardianId = new ObjectId();
  const childProfileId = new ObjectId();
  const invitationId = new ObjectId();
  const now = new Date("2026-12-11T10:05:00.000Z");
  const validCode = "ABCD2345";

  function buildMocks(overrides = {}) {
    const users = {
      findOne: vi.fn().mockResolvedValue({
        _id: childUserId,
        role: "nino",
      }),
    };
    const childProfiles = {
      findOne: vi.fn().mockResolvedValue(null),
      findOneAndUpdate: vi.fn().mockResolvedValue({
        _id: childProfileId,
        userId: childUserId,
        nickname: "Lucía",
      }),
      updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    const linkInvitations = {
      findOneAndUpdate: vi.fn().mockResolvedValue({
        _id: invitationId,
        childProfileId,
        createdBy: guardianId,
      }),
      updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    };
    const guardianChildLinks = {
      findOneAndUpdate: vi.fn().mockResolvedValue({
        guardianId,
        childProfileId,
        status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
      }),
    };

    return {
      users,
      childProfiles,
      linkInvitations,
      guardianChildLinks,
      ...overrides,
    };
  }

  it("canjea la invitación y crea el vínculo", async () => {
    const mocks = buildMocks();

    const result = await redeemLinkInvitation({
      ...mocks,
      childUserId: childUserId.toString(),
      code: "abcd-2345",
      now,
    });

    expect(mocks.users.findOne).toHaveBeenCalledWith({
      _id: childUserId,
      role: "nino",
    });
    expect(mocks.childProfiles.findOne).toHaveBeenCalledWith({
      userId: childUserId,
    });
    expect(mocks.linkInvitations.findOneAndUpdate).toHaveBeenCalledWith(
      {
        tokenHash: hashLinkCode(validCode),
        usedAt: null,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          usedAt: now,
          usedBy: childUserId,
        },
      },
      { returnDocument: "after" },
    );
    expect(mocks.childProfiles.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: childProfileId,
        userId: { $exists: false },
      },
      {
        $set: {
          userId: childUserId,
          updatedAt: now,
        },
      },
      { returnDocument: "after" },
    );
    expect(mocks.guardianChildLinks.findOneAndUpdate).toHaveBeenCalledWith(
      {
        guardianId,
        childProfileId,
      },
      {
        $set: {
          status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
          revokedAt: null,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    expect(result.profile).toMatchObject({
      _id: childProfileId,
      userId: childUserId,
    });
    expect(result.link).toMatchObject({
      guardianId,
      childProfileId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    });
  });

  it("rechaza a un tutor que intenta canjear", async () => {
    const mocks = buildMocks();

    mocks.users.findOne.mockResolvedValue({
      _id: childUserId,
      role: "tutor",
    });

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: validCode,
        now,
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: "NOT_AUTHORIZED",
    });

    expect(mocks.linkInvitations.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("rechaza un código con formato inválido", async () => {
    const mocks = buildMocks();

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: "abc",
        now,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "INVALID_LINK_CODE",
    });

    expect(mocks.childProfiles.findOne).not.toHaveBeenCalled();
    expect(mocks.linkInvitations.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("rechaza si la cuenta infantil ya tiene un perfil", async () => {
    const mocks = buildMocks();

    mocks.childProfiles.findOne.mockResolvedValue({
      _id: new ObjectId(),
      userId: childUserId,
    });

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: validCode,
        now,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "CHILD_ALREADY_HAS_PROFILE",
    });

    expect(mocks.linkInvitations.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("rechaza si la cuenta infantil obtiene un perfil en una petición simultánea", async () => {
    const mocks = buildMocks();
    const duplicate = Object.assign(new Error("duplicate"), { code: 11000 });

    mocks.childProfiles.findOneAndUpdate.mockRejectedValue(duplicate);

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: validCode,
        now,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "CHILD_ALREADY_HAS_PROFILE",
    });

    expect(mocks.childProfiles.updateOne).toHaveBeenCalledOnce();
    expect(mocks.linkInvitations.updateOne).toHaveBeenCalledOnce();
  });

  it("rechaza una invitación usada, caducada o inexistente", async () => {
    const mocks = buildMocks();

    mocks.linkInvitations.findOneAndUpdate.mockResolvedValue(null);

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: validCode,
        now,
      }),
    ).rejects.toMatchObject({
      status: 400,
      code: "INVALID_LINK_CODE",
    });

    expect(mocks.childProfiles.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("rechaza un perfil que ya fue vinculado", async () => {
    const mocks = buildMocks();

    mocks.childProfiles.findOneAndUpdate.mockResolvedValue(null);

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: validCode,
        now,
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: "CHILD_PROFILE_ALREADY_LINKED",
    });

    expect(mocks.guardianChildLinks.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("libera el perfil y la invitación si falla el vínculo", async () => {
    const mocks = buildMocks();

    mocks.guardianChildLinks.findOneAndUpdate.mockRejectedValue(
      new Error("fallo de vínculo"),
    );

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: validCode,
        now,
      }),
    ).rejects.toThrow("fallo de vínculo");

    expect(mocks.childProfiles.updateOne).toHaveBeenCalledWith(
      { _id: childProfileId, userId: childUserId },
      { $unset: { userId: "" }, $set: { updatedAt: now } },
    );
    expect(mocks.linkInvitations.updateOne).toHaveBeenCalledWith(
      { _id: invitationId, usedBy: childUserId },
      { $set: { usedAt: null, usedBy: null } },
    );
  });

  it("libera el perfil y la invitación si el vínculo no se devuelve", async () => {
    const mocks = buildMocks();

    mocks.guardianChildLinks.findOneAndUpdate.mockResolvedValue(null);

    await expect(
      redeemLinkInvitation({
        ...mocks,
        childUserId,
        code: validCode,
        now,
      }),
    ).rejects.toMatchObject({
      status: 500,
      code: "LINK_CREATION_FAILED",
    });

    expect(mocks.childProfiles.updateOne).toHaveBeenCalledOnce();
    expect(mocks.linkInvitations.updateOne).toHaveBeenCalledOnce();
  });
});
