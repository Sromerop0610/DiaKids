import { ObjectId } from "mongodb";

export const LINK_INVITATION_COLLECTION = "linkInvitations";
export const LINK_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const LINK_CODE_LENGTH = 8;
export const LINK_CODE_TTL_MS = 15 * 60 * 1000;

export const linkInvitationIndexes = [
  {
    key: { tokenHash: 1 },
    name: "uniq_link_invitation_token",
    unique: true,
  },
  {
    // MongoDB elimina la invitación al caducar. La validación de la API
    // también comprueba `expiresAt`, porque el monitor TTL no es inmediato.
    key: { expiresAt: 1 },
    name: "link_invitation_ttl",
    expireAfterSeconds: 0,
  },
  {
    key: { childProfileId: 1, createdAt: -1 },
    name: "link_invitations_by_profile",
  },
];

export function buildLinkInvitation({
  childProfileId,
  tokenHash,
  createdBy,
  now = new Date(),
  ttlMs = LINK_CODE_TTL_MS,
}) {
  if (!(childProfileId instanceof ObjectId)) {
    throw new TypeError("childProfileId debe ser un ObjectId.");
  }

  if (typeof tokenHash !== "string" || tokenHash.trim().length === 0) {
    throw new TypeError("tokenHash debe ser una cadena no vacía.");
  }

  if (!(createdBy instanceof ObjectId)) {
    throw new TypeError("createdBy debe ser un ObjectId.");
  }

  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError("now debe ser una fecha válida.");
  }

  if (!Number.isInteger(ttlMs) || ttlMs <= 0) {
    throw new TypeError("ttlMs debe ser un entero positivo.");
  }

  return {
    // Nunca se guarda el código en claro, solo su hash.
    childProfileId,
    tokenHash,
    expiresAt: new Date(now.getTime() + ttlMs),
    usedAt: null,
    usedBy: null,
    createdBy,
    createdAt: now,
  };
}
