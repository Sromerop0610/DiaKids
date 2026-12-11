import { ObjectId } from "mongodb";

export const CHILD_PROFILE_COLLECTION = "childProfiles";
export const CHILD_PROFILE_NICKNAME_MAX_LENGTH = 40;

function hasControlCharacters(value) {
  for (const character of value) {
    const codePoint = character.codePointAt(0);

    if (codePoint <= 0x1f || codePoint === 0x7f) {
      return true;
    }
  }

  return false;
}

export const childProfileIndexes = [
  {
    // Un perfil solo se indexa cuando ya está asociado a una cuenta infantil.
    // Así pueden coexistir varios perfiles pendientes sin `userId`.
    key: { userId: 1 },
    name: "uniq_child_profile_user",
    unique: true,
    partialFilterExpression: { userId: { $type: "objectId" } },
  },
  {
    key: { createdBy: 1, createdAt: -1 },
    name: "child_profiles_by_creator",
  },
];

export function normalizeNickname(value) {
  if (typeof value !== "string" || hasControlCharacters(value)) {
    return null;
  }

  const nickname = value.trim().replace(/\s+/g, " ");

  if (nickname.length < 1 || nickname.length > CHILD_PROFILE_NICKNAME_MAX_LENGTH) {
    return null;
  }

  return nickname;
}

export function buildPendingChildProfile({ nickname, createdBy, now = new Date() }) {
  const normalizedNickname = normalizeNickname(nickname);

  if (!normalizedNickname) {
    throw new TypeError(
      `El apodo debe tener entre 1 y ${CHILD_PROFILE_NICKNAME_MAX_LENGTH} caracteres válidos.`,
    );
  }

  if (!(createdBy instanceof ObjectId)) {
    throw new TypeError("createdBy debe ser un ObjectId.");
  }

  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError("now debe ser una fecha válida.");
  }

  return {
    nickname: normalizedNickname,
    createdBy,
    createdAt: now,
    updatedAt: now,
  };
}
