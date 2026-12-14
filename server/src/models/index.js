import { CHILD_PROFILE_COLLECTION, childProfileIndexes } from "./childProfile.js";
import { GLUCOSE_RECORD_COLLECTION, glucoseRecordIndexes } from "./glucoseRecord.js";
import {
  GUARDIAN_CHILD_LINK_COLLECTION,
  guardianChildLinkIndexes,
} from "./guardianChildLink.js";
import { LINK_INVITATION_COLLECTION, linkInvitationIndexes } from "./linkInvitation.js";

export const MODEL_COLLECTIONS = Object.freeze([
  { name: CHILD_PROFILE_COLLECTION, indexes: childProfileIndexes },
  { name: LINK_INVITATION_COLLECTION, indexes: linkInvitationIndexes },
  { name: GUARDIAN_CHILD_LINK_COLLECTION, indexes: guardianChildLinkIndexes },
  { name: GLUCOSE_RECORD_COLLECTION, indexes: glucoseRecordIndexes },
]);

export function getModelCollections(database) {
  if (!database || !database.db || typeof database.db.collection !== "function") {
    throw new TypeError("Se requiere una base de datos de MongoDB.");
  }

  return {
    childProfiles: database.db.collection(CHILD_PROFILE_COLLECTION),
    linkInvitations: database.db.collection(LINK_INVITATION_COLLECTION),
    guardianChildLinks: database.db.collection(GUARDIAN_CHILD_LINK_COLLECTION),
    glucoseRecords: database.db.collection(GLUCOSE_RECORD_COLLECTION),
  };
}

export async function ensureModelIndexes(database) {
  if (!database || typeof database.collection !== "function") {
    throw new TypeError("Se requiere una base de datos de MongoDB.");
  }

  await Promise.all(
    MODEL_COLLECTIONS.map(({ name, indexes }) =>
      database.collection(name).createIndexes(indexes),
    ),
  );
}
