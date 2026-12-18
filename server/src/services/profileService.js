import { ObjectId } from "mongodb";
import { normalizeNickname } from "../models/childProfile.js";
import { GUARDIAN_CHILD_LINK_STATUS } from "../models/guardianChildLink.js";

const CHILD_ROLE = "nino";
const GUARDIAN_ROLE = "tutor";

const PROFILE_NOT_FOUND_MESSAGE = "Perfil no encontrado";

export class ProfileServiceError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "ProfileServiceError";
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

function requireObjectId(value) {
  const objectId = toObjectId(value);

  if (!objectId) {
    throw new ProfileServiceError(403, "NOT_AUTHORIZED", "No autorizado");
  }

  return objectId;
}

function profileNotFound() {
  return new ProfileServiceError(
    404,
    "PROFILE_NOT_FOUND",
    PROFILE_NOT_FOUND_MESSAGE,
  );
}

export function serializeChildProfile(profile) {
  return {
    id: profile._id.toString(),
    nickname: profile.nickname,
    linked: Boolean(profile.userId),
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
}

export async function listChildProfiles({
  childProfiles,
  guardianChildLinks,
  guardianId,
}) {
  const guardianObjectId = requireObjectId(guardianId);
  const links = await guardianChildLinks
    .find({
      guardianId: guardianObjectId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    })
    .toArray();

  if (links.length === 0) {
    return [];
  }

  const profileIds = links.map((link) => link.childProfileId);

  return childProfiles
    .find({ _id: { $in: profileIds } })
    .sort({ createdAt: 1 })
    .toArray();
}

export async function getChildProfile({
  childProfiles,
  guardianChildLinks,
  requesterId,
  requesterRole,
  profileId,
}) {
  const requesterObjectId = requireObjectId(requesterId);
  const profileObjectId = toObjectId(profileId);

  if (!profileObjectId) {
    throw profileNotFound();
  }

  if (requesterRole === CHILD_ROLE) {
    const profile = await childProfiles.findOne({
      _id: profileObjectId,
      userId: requesterObjectId,
    });

    if (!profile) {
      throw profileNotFound();
    }

    return profile;
  }

  if (requesterRole === GUARDIAN_ROLE) {
    const link = await guardianChildLinks.findOne({
      guardianId: requesterObjectId,
      childProfileId: profileObjectId,
      status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    });

    if (!link) {
      throw profileNotFound();
    }

    const profile = await childProfiles.findOne({ _id: profileObjectId });

    if (!profile) {
      throw profileNotFound();
    }

    return profile;
  }

  throw profileNotFound();
}

export async function getOwnChildProfile({ childProfiles, childUserId }) {
  const childObjectId = requireObjectId(childUserId);
  const profile = await childProfiles.findOne({ userId: childObjectId });

  if (!profile) {
    throw profileNotFound();
  }

  return profile;
}

export async function updateChildProfile({
  childProfiles,
  guardianChildLinks,
  guardianId,
  profileId,
  nickname,
  now = new Date(),
}) {
  const guardianObjectId = requireObjectId(guardianId);
  const profileObjectId = toObjectId(profileId);

  if (!profileObjectId) {
    throw profileNotFound();
  }

  const link = await guardianChildLinks.findOne({
    guardianId: guardianObjectId,
    childProfileId: profileObjectId,
    status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
  });

  if (!link) {
    throw profileNotFound();
  }

  const normalizedNickname = normalizeNickname(nickname);

  if (!normalizedNickname) {
    throw new ProfileServiceError(
      400,
      "INVALID_CHILD_PROFILE",
      "El apodo del perfil no es válido",
    );
  }

  const profile = await childProfiles.findOneAndUpdate(
    { _id: profileObjectId },
    {
      $set: {
        nickname: normalizedNickname,
        updatedAt: now,
      },
    },
    { returnDocument: "after" },
  );

  if (!profile) {
    throw profileNotFound();
  }

  return profile;
}
