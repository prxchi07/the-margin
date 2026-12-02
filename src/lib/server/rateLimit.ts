import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb, serverToday } from "./admin";

/*
  A daily limit per user on AI requests, so nobody (and no bug) can run up
  the AI bill. Shared by every AI feature. Change it with AI_DAILY_LIMIT.

  Counts live in Firestore at users/{uid}/usage/{date} → { aiRequests }.
  Why not in memory? A hosted app runs several copies of the server and
  restarts them often; each copy would keep its own count, so the limit
  wouldn't really limit. Firestore is one shared counter for all of them.
  The security rules make `usage` read-only for users, so nobody can reset
  their own count from the browser.

  A "transaction" reads the count and writes the new one as one step, so two
  requests at the same moment can't both see "29" and both get through.

  If Firestore can't be reached (e.g. your laptop has no Admin credentials),
  it falls back to an in-memory count and logs a warning once.
*/

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 30);
const memoryCounts = new Map<string, number>(); // fallback only
let warned = false;

function usageRef(uid: string) {
  return adminDb().doc(`users/${uid}/usage/${serverToday()}`);
}

function warnOnce(error: unknown) {
  if (!warned) console.warn("AI limit: Firestore unavailable, using in-memory counts.", error);
  warned = true;
}

/** Count one request. Returns allowed=false if the user is already at today's limit. */
export async function takeDailyQuota(uid: string): Promise<{ allowed: boolean; remaining: number }> {
  try {
    const db = adminDb();
    return await db.runTransaction(async (transaction) => {
      const ref = usageRef(uid);
      const snapshot = await transaction.get(ref);
      const used = (snapshot.get("aiRequests") as number | undefined) ?? 0;
      if (used >= DAILY_LIMIT) return { allowed: false, remaining: 0 };
      transaction.set(ref, { aiRequests: FieldValue.increment(1), date: serverToday() }, { merge: true });
      return { allowed: true, remaining: DAILY_LIMIT - used - 1 };
    });
  } catch (error) {
    warnOnce(error);
    const key = `${uid}:${serverToday()}`;
    const used = memoryCounts.get(key) ?? 0;
    if (used >= DAILY_LIMIT) return { allowed: false, remaining: 0 };
    memoryCounts.set(key, used + 1);
    return { allowed: true, remaining: DAILY_LIMIT - used - 1 };
  }
}

/** How many requests are left today, without using one. */
export async function remainingQuota(uid: string): Promise<number> {
  try {
    const snapshot = await usageRef(uid).get();
    return Math.max(0, DAILY_LIMIT - ((snapshot.get("aiRequests") as number | undefined) ?? 0));
  } catch (error) {
    warnOnce(error);
    return Math.max(0, DAILY_LIMIT - (memoryCounts.get(`${uid}:${serverToday()}`) ?? 0));
  }
}
