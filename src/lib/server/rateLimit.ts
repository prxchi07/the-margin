import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { limitFrom, requestsLeft, type Limits } from "@/lib/aiLimits";
import { adminDb, serverToday } from "./admin";
import type { Caller } from "./verifyUser";

/*
  A daily limit on AI requests, so nobody (and no bug) can run up the AI bill.
  Shared by every AI feature. The rules are in lib/aiLimits.ts.

  Counts live in Firestore:
    users/{uid}/usage/{date}   → { aiRequests }  one person's
    guestUsage/{date}          → { aiRequests }  all guests together
  Why not in memory? A hosted app runs several copies of the server and
  restarts them often; each copy would keep its own count, so the limit
  wouldn't really limit. Browsers can't write either of these (firestore.rules:
  `usage` is read-only and no rule matches guestUsage, so it's closed).

  A "transaction" reads the counts and writes the new ones as one step, so two
  requests at the same moment can't both see "29" and both get through.

  If Firestore can't be reached (e.g. your laptop has no Admin credentials), it
  falls back to an in-memory count for signed-in people. Guests are refused then:
  without the shared count there would be no real limit on them.
*/

const LIMITS: Limits = {
  user: limitFrom(process.env.AI_DAILY_LIMIT, 30),
  guest: limitFrom(process.env.AI_GUEST_DAILY_LIMIT, 3),
  allGuests: limitFrom(process.env.AI_ALL_GUESTS_DAILY_LIMIT, 60),
};
const memoryCounts = new Map<string, number>(); // fallback only
let warned = false;

const personRef = (uid: string) => adminDb().doc(`users/${uid}/usage/${serverToday()}`);
const guestsRef = () => adminDb().doc(`guestUsage/${serverToday()}`);
const usedIn = (snapshot: FirebaseFirestore.DocumentSnapshot) => (snapshot.get("aiRequests") as number | undefined) ?? 0;

function warnOnce(error: unknown) {
  if (!warned) console.warn("AI limit: Firestore unavailable, using in-memory counts (guests refused).", error);
  warned = true;
}

function memoryKey(uid: string) {
  return `${uid}:${serverToday()}`;
}

/** Count one request. Returns allowed=false if the limit is already reached. */
export async function takeDailyQuota({ uid, isGuest }: Caller): Promise<{ allowed: boolean; remaining: number }> {
  try {
    return await adminDb().runTransaction(async (transaction) => {
      const person = personRef(uid);
      const usedByThem = usedIn(await transaction.get(person));
      const usedByAllGuests = isGuest ? usedIn(await transaction.get(guestsRef())) : 0;
      const left = requestsLeft(isGuest, usedByThem, usedByAllGuests, LIMITS);
      if (left <= 0) return { allowed: false, remaining: 0 };
      const addOne = { aiRequests: FieldValue.increment(1), date: serverToday() };
      transaction.set(person, addOne, { merge: true });
      if (isGuest) transaction.set(guestsRef(), addOne, { merge: true });
      return { allowed: true, remaining: left - 1 };
    });
  } catch (error) {
    warnOnce(error);
    if (isGuest) return { allowed: false, remaining: 0 };
    const used = memoryCounts.get(memoryKey(uid)) ?? 0;
    if (used >= LIMITS.user) return { allowed: false, remaining: 0 };
    memoryCounts.set(memoryKey(uid), used + 1);
    return { allowed: true, remaining: LIMITS.user - used - 1 };
  }
}

/** How many requests are left today, without using one. */
export async function remainingQuota({ uid, isGuest }: Caller): Promise<number> {
  try {
    const usedByThem = usedIn(await personRef(uid).get());
    const usedByAllGuests = isGuest ? usedIn(await guestsRef().get()) : 0;
    return requestsLeft(isGuest, usedByThem, usedByAllGuests, LIMITS);
  } catch (error) {
    warnOnce(error);
    return isGuest ? 0 : Math.max(0, LIMITS.user - (memoryCounts.get(memoryKey(uid)) ?? 0));
  }
}

/** What to tell someone who has reached the limit. */
export function quotaMessage({ isGuest }: Caller): string {
  return isGuest ? "The demo's AI requests are used up for today. Sign in with Google to get your own." : "You've reached today's AI limit. Try again tomorrow.";
}
