import { createHmac, randomInt } from "node:crypto";
import { ObjectId } from "mongodb";
import { buildPendingChildProfile } from "../models/childProfile.js";
import { GUARDIAN_CHILD_LINK_STATUS } from "../models/guardianChildLink.js";
import {
  LINK_CODE_ALPHABET,
  LINK_CODE_LENGTH,
  buildLinkInvitation,
} from "../models/linkInvitation.js";

const CHILD_ROLE = "nino";
const GUARDIAN_ROLE = "tutor";
const MAX_CODE_GENERATION_ATTEMPTS = 5;
const LINK_CODE_SECRET_MIN_LENGTH = 16;

const INVALID_LINK_CODE_MESSAGE =
  "Código de vinculación inválido o caducado";

export class LinkServiceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "LinkServiceError";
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

function getLinkCodeSecret() {
  const secret = process.env.LINK_CODE_SECRET;

  if (
    typeof secret !== "string" ||
    secret.length < LINK_CODE_SECRET_MIN_LENGTH
  ) {
    throw new LinkServiceError(
      500,
      "LINK_CODE_SECRET_MISSING",
      "La configuración del servidor no está completa",
    );
  }

  return secret;
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

async function assertUserRole(users, userId, role) {
  const objectId = toObjectId(userId);

  if (!objectId) {
    throw new LinkServiceError(403, "NOT_AUTHORIZED", "No autorizado");
  }

  const user = await users.findOne({ _id: objectId, role });

  if (!user || user.role !== role) {
    throw new LinkServiceError(403, "NOT_AUTHORIZED", "No autorizado");
  }

  return objectId;
}

export function normalizeLinkCode(value) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.toUpperCase().replace(/[\s-]/g, "");

  if (normalized.length !== LINK_CODE_LENGTH) {
    return null;
  }

  for (const character of normalized) {
    if (!LINK_CODE_ALPHABET.includes(character)) {
      return null;
    }
  }

  return normalized;
}

export function generateLinkCode() {
  let code = "";

  for (let index = 0; index < LINK_CODE_LENGTH; index += 1) {
    code += LINK_CODE_ALPHABET[randomInt(LINK_CODE_ALPHABET.length)];
  }

  return code;
}

export function hashLinkCode(code) {
  const normalized = normalizeLinkCode(code);

  if (!normalized) {
    throw new LinkServiceError(
      400,
      "INVALID_LINK_CODE",
      INVALID_LINK_CODE_MESSAGE,
    );
  }

  return createHmac("sha256", getLinkCodeSecret())
    .update(normalized)
    .digest("hex");
}

async function rollbackRedemption({
  childProfiles,
  linkInvitations,
  profileId,
  invitationId,
  childUserId,
  now,
}) {
  await Promise.allSettled([
    childProfiles.updateOne(
      { _id: profileId, userId: childUserId },
      { $unset: { userId: "" }, $set: { updatedAt: now } },
    ),
    linkInvitations.updateOne(
      { _id: invitationId, usedBy: childUserId },
      { $set: { usedAt: null, usedBy: null } },
    ),
  ]);
}

export async function createChildProfileInvitation({
  users,
  childProfiles,
  linkInvitations,
  guardianId,
  nickname,
  now = new Date(),
}) {
  const guardianObjectId = await assertUserRole(
    users,
    guardianId,
    GUARDIAN_ROLE,
  );
  const profileId = new ObjectId();
  let profile;

  try {
    profile = {
      _id: profileId,
      ...buildPendingChildProfile({
        nickname,
        createdBy: guardianObjectId,
        now,
      }),
    };
  } catch (error) {
    throw new LinkServiceError(
      400,
      "INVALID_CHILD_PROFILE",
      error.message,
    );
  }

  for (
    let attempt = 0;
    attempt < MAX_CODE_GENERATION_ATTEMPTS;
    attempt += 1
  ) {
    const code = generateLinkCode();
    const invitation = {
      _id: new ObjectId(),
      ...buildLinkInvitation({
        childProfileId: profileId,
        tokenHash: hashLinkCode(code),
        createdBy: guardianObjectId,
        now,
      }),
    };

    try {
      await linkInvitations.insertOne(invitation);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        continue;
      }

      throw error;
    }

    try {
      await childProfiles.insertOne(profile);
    } catch (error) {
      // La invitación caducará sola si la limpieza también falla.
      await linkInvitations
        .deleteOne({ _id: invitation._id })
        .catch(() => {});
      throw error;
    }

    return {
      profile,
      code,
      expiresAt: invitation.expiresAt,
    };
  }

  throw new LinkServiceError(
    500,
    "LINK_CODE_GENERATION_FAILED",
    "No se pudo generar el código de vinculación",
  );
}

export async function redeemLinkInvitation({
  users,
  childProfiles,
  linkInvitations,
  guardianChildLinks,
  childUserId,
  code,
  now = new Date(),
}) {
  const childObjectId = await assertUserRole(users, childUserId, CHILD_ROLE);
  const normalizedCode = normalizeLinkCode(code);

  if (!normalizedCode) {
    throw new LinkServiceError(
      400,
      "INVALID_LINK_CODE",
      INVALID_LINK_CODE_MESSAGE,
    );
  }

  const tokenHash = hashLinkCode(normalizedCode);
  const existingProfile = await childProfiles.findOne({
    userId: childObjectId,
  });

  if (existingProfile) {
    throw new LinkServiceError(
      409,
      "CHILD_ALREADY_HAS_PROFILE",
      "La cuenta infantil ya tiene un perfil",
    );
  }

  const invitation = await linkInvitations.findOneAndUpdate(
    {
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        usedAt: now,
        usedBy: childObjectId,
      },
    },
    { returnDocument: "after" },
  );

  if (!invitation) {
    throw new LinkServiceError(
      400,
      "INVALID_LINK_CODE",
      INVALID_LINK_CODE_MESSAGE,
    );
  }

  let profile;

  try {
    profile = await childProfiles.findOneAndUpdate(
      {
        _id: invitation.childProfileId,
        userId: { $exists: false },
      },
      {
        $set: {
          userId: childObjectId,
          updatedAt: now,
        },
      },
      { returnDocument: "after" },
    );
  } catch (error) {
    await rollbackRedemption({
      childProfiles,
      linkInvitations,
      profileId: invitation.childProfileId,
      invitationId: invitation._id,
      childUserId: childObjectId,
      now,
    });

    if (isDuplicateKeyError(error)) {
      throw new LinkServiceError(
        409,
        "CHILD_ALREADY_HAS_PROFILE",
        "La cuenta infantil ya tiene un perfil",
      );
    }

    throw error;
  }

  if (!profile) {
    throw new LinkServiceError(
      409,
      "CHILD_PROFILE_ALREADY_LINKED",
      "El perfil ya está vinculado a una cuenta infantil",
    );
  }

  let link;

  try {
    link = await guardianChildLinks.findOneAndUpdate(
      {
        guardianId: invitation.createdBy,
        childProfileId: profile._id,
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
  } catch (error) {
    await rollbackRedemption({
      childProfiles,
      linkInvitations,
      profileId: profile._id,
      invitationId: invitation._id,
      childUserId: childObjectId,
      now,
    });
    throw error;
  }

  if (!link) {
    await rollbackRedemption({
      childProfiles,
      linkInvitations,
      profileId: profile._id,
      invitationId: invitation._id,
      childUserId: childObjectId,
      now,
    });
    throw new LinkServiceError(
      500,
      "LINK_CREATION_FAILED",
      "No se pudo crear el vínculo tutor-menor",
    );
  }

  return { profile, link };
}
