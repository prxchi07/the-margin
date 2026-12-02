import { verifyUser } from "@/lib/server/verifyUser";
import { appCheckPasses } from "@/lib/server/appCheck";
import { deleteAccount } from "@/lib/server/deleteAccount";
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
    await deleteAccount(uid);
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Account delete failed:", error);
    return fail(500, "Couldn't delete everything. Try again, or contact the app owner.");
  }
}
