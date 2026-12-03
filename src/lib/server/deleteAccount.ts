import "server-only";
import { adminAuth, adminBucket, adminDb } from "./admin";

/**
 * Permanently delete an account: its data, connector tokens, shares, files and
 * then the sign-in itself. `uid` must be one we've verified ourselves.
 */
export async function deleteAccount(uid: string): Promise<void> {
  const db = adminDb();
  // recursiveDelete removes a document AND everything nested under it
  await db.recursiveDelete(db.doc(`users/${uid}`));

  const tokens = await db.collection("connectorTokens").where("uid", "==", uid).get();
  const shares = await db.collection("shares").where("ownerUid", "==", uid).get();
  const feedback = await db.collection("feedback").where("uid", "==", uid).get();
  const batch = db.batch();
  [...tokens.docs, ...shares.docs, ...feedback.docs].forEach((doc) => batch.delete(doc.ref));
  batch.delete(db.doc(`demoVisits/${uid}`));
  await batch.commit();

  // Uploaded files live in Storage under users/{uid}/
  await adminBucket().deleteFiles({ prefix: `users/${uid}/` }).catch((error) => console.warn("Storage cleanup:", error));

  await adminAuth().deleteUser(uid);
}
