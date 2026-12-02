import "server-only";
import type { UserRecord } from "firebase-admin/auth";
import { isFinished, isGuestAccount, type AccountFacts, type DemoVisit } from "@/lib/demoCleanup";
import { adminAuth, adminDb } from "./admin";
import { deleteAccount } from "./deleteAccount";

/*
  Deletes finished demo accounts. There's no timer service: it runs when
  somebody has the app open (see /api/version), at most once every 10 minutes
  across all copies of the server. The rules are in lib/demoCleanup.ts.
*/
const GAP_MS = 10 * 60_000;
const MAX_PER_SWEEP = 20;
let lastAttempt = 0; // this copy of the server; saves asking the database every time

const visitRef = (uid: string) => adminDb().doc(`demoVisits/${uid}`);

/** The open demo page reports in ("seen"), or says it's closing ("end"). */
export async function recordVisit(uid: string, event: "seen" | "end"): Promise<void> {
  const now = Date.now();
  if (event === "seen") await visitRef(uid).set({ lastSeenAt: now, endedAt: null });
  else await visitRef(uid).set({ endedAt: now }, { merge: true });
}

function factsOf(user: UserRecord): AccountFacts {
  const times = [user.metadata.lastRefreshTime, user.metadata.lastSignInTime, user.metadata.creationTime].map((t) => (t ? Date.parse(t) : NaN)).filter(Number.isFinite);
  return { email: user.email, phoneNumber: user.phoneNumber, providerCount: user.providerData.length, lastUsedAt: times.length > 0 ? Math.max(...times) : null };
}

async function visitOf(uid: string): Promise<DemoVisit> {
  const snapshot = await visitRef(uid).get();
  const lastSeenAt: unknown = snapshot.get("lastSeenAt");
  const endedAt: unknown = snapshot.get("endedAt");
  return typeof lastSeenAt === "number" ? { lastSeenAt, endedAt: typeof endedAt === "number" ? endedAt : null } : null;
}

/** Only one sweep at a time, and not too often (a transaction, like the AI limit). */
async function myTurn(now: number): Promise<boolean> {
  if (now - lastAttempt < GAP_MS) return false;
  lastAttempt = now;
  const ref = adminDb().doc("demoVisits/_sweep");
  return adminDb().runTransaction(async (transaction) => {
    const last = (await transaction.get(ref)).get("at") as number | undefined;
    if (last !== undefined && now - last < GAP_MS) return false;
    transaction.set(ref, { at: now });
    return true;
  });
}

export async function sweepDemos(): Promise<number> {
  const now = Date.now();
  try {
    if (!(await myTurn(now))) return 0;
    let deleted = 0;
    let page: string | undefined;
    do {
      const list = await adminAuth().listUsers(1000, page);
      for (const user of list.users) {
        if (deleted >= MAX_PER_SWEEP) return deleted;
        if (!isGuestAccount(factsOf(user)) || !isFinished(factsOf(user), await visitOf(user.uid), now)) continue;
        // Look again right before deleting: they may have just come back, or turned it into a real account
        const latest = await adminAuth().getUser(user.uid);
        if (!isFinished(factsOf(latest), await visitOf(user.uid), Date.now())) continue;
        await deleteAccount(user.uid);
        deleted += 1;
      }
      page = list.pageToken;
    } while (page);
    return deleted;
  } catch (error) {
    console.warn("Demo clean-up skipped:", error); // never a reason to break a page
    return 0;
  }
}
