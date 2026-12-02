import { verifyUser } from "@/lib/server/verifyUser";
import { appCheckPasses } from "@/lib/server/appCheck";
import { adminAuth, adminBucket, adminDb } from "@/lib/server/admin";
import { fail } from "@/lib/server/ai/guard";

/*
  DELETE /api/account — permanently delete the signed-in user's account:
    1. all their data (users/{uid} and every collection under it)
    2. their connector tokens, shared items and uploaded files
    3. the sign-in account itself
  The uid comes from the verified ID token, never from the request body, so
  nobody can delete someone else's account.
*/
export async function DELETE(request: Request) {
  if (!(await appCheckPasses(request))) return fail(403, "This request didn't come from the app.");
  const uid = await verifyUser(request);
  if (uid === null) return fail(401, "Please sign in again.");

  try {
    const db = adminDb();
    // recursiveDelete removes a document AND everything nested under it
    await db.recursiveDelete(db.doc(`users/${uid}`));

    const tokens = await db.collection("connectorTokens").where("uid", "==", uid).get();
    const shares = await db.collection("shares").where("ownerUid", "==", uid).get();
    const batch = db.batch();
    [...tokens.docs, ...shares.docs].forEach((doc) => batch.delete(doc.ref));
    await batch.commit();

    // Uploaded files (note attachments) live in Storage under users/{uid}/
    await adminBucket().deleteFiles({ prefix: `users/${uid}/` }).catch((error) => console.warn("Storage cleanup:", error));

    await adminAuth().deleteUser(uid);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Account delete failed:", error);
    return fail(500, "Couldn't delete everything. Try again, or contact the app owner.");
  }
}
