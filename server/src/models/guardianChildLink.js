import { ObjectId } from "mongodb";

export const GUARDIAN_CHILD_LINK_COLLECTION = "guardianChildLinks";

export const GUARDIAN_CHILD_LINK_STATUS = Object.freeze({
  ACTIVE: "active",
  REVOKED: "revoked",
});

export const GUARDIAN_CHILD_LINK_STATUSES = Object.freeze(
  Object.values(GUARDIAN_CHILD_LINK_STATUS),
);

export const guardianChildLinkIndexes = [
  {
    // Una misma pareja tutor-menor no puede tener más de un documento.
    // Si se revoca, se actualiza este mismo documento al volver a vincular.
    key: { guardianId: 1, childProfileId: 1 },
    name: "uniq_guardian_child_link",
    unique: true,
  },
  {
    key: { guardianId: 1, status: 1 },
    name: "guardian_links_by_guardian_status",
  },
  {
    key: { childProfileId: 1, status: 1 },
    name: "guardian_links_by_profile_status",
  },
];

export function buildGuardianChildLink({ guardianId, childProfileId, now = new Date() }) {
  if (!(guardianId instanceof ObjectId)) {
    throw new TypeError("guardianId debe ser un ObjectId.");
  }

  if (!(childProfileId instanceof ObjectId)) {
    throw new TypeError("childProfileId debe ser un ObjectId.");
  }

  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError("now debe ser una fecha válida.");
  }

  return {
    guardianId,
    childProfileId,
    status: GUARDIAN_CHILD_LINK_STATUS.ACTIVE,
    createdAt: now,
    revokedAt: null,
    updatedAt: now,
  };
}
