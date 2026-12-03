import { FieldValue } from "firebase-admin/firestore";
import { appCheckPasses } from "@/lib/server/appCheck";
import { fail, readJsonBody } from "@/lib/server/ai/guard";
import { adminDb, serverToday } from "@/lib/server/admin";
import { verifyCaller } from "@/lib/server/verifyUser";
import { cleanFeedback } from "@/lib/feedback";

/*
  POST /api/feedback — saves a message to the `feedback` collection, which only
  the owner can read (Firebase console). No rule matches it, so browsers can't.
  A few a day per person, so it can't be used to fill the database.
*/
const DAILY = { user: 10, guest: 2 };

export async function POST(request: Request) {
  if (!(await appCheckPasses(request))) return fail(403, "This request didn't come from the app.");
  const caller = await verifyCaller(request);
  if (caller === null) return fail(401, "Please sign in again.");
  const feedback = cleanFeedback(await readJsonBody(request));
  if (feedback === null) return fail(400, "Write a few words first.");

  try {
    const db = adminDb();
    const usage = db.doc(`users/${caller.uid}/usage/${serverToday()}`);
    const limit = caller.isGuest ? DAILY.guest : DAILY.user;
    const saved = await db.runTransaction(async (transaction) => {
      const used = ((await transaction.get(usage)).get("feedback") as number | undefined) ?? 0;
      if (used >= limit) return false;
      transaction.set(usage, { feedback: FieldValue.increment(1), date: serverToday() }, { merge: true });
      transaction.set(db.collection("feedback").doc(), { ...feedback, uid: caller.uid, guest: caller.isGuest, createdAt: new Date().toISOString() });
      return true;
    });
    return saved ? Response.json({ ok: true }) : fail(429, "That's plenty for today, thank you! Try again tomorrow.");
  } catch (error) {
    console.error("Feedback not saved:", error);
    return fail(503, "Couldn't send it just now. Please try again later.");
  }
}
