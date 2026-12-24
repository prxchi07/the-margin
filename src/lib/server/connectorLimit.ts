import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { limitFrom } from "@/lib/aiLimits";
import { adminDb, serverToday } from "./admin";

/*
  A daily limit on tool calls from connected AI apps. Each call reads
  Firestore, which costs money, so a leaked token or an AI stuck in a loop
  must not be able to call forever. One count per PERSON (not per token), so
  making more tokens doesn't give more calls.

  Stored next to the AI count: users/{uid}/usage/{date} → { connectorCalls }.
  Browsers can't write there (firestore.rules).
*/
export const CONNECTOR_DAILY_LIMIT = limitFrom(process.env.CONNECTOR_DAILY_LIMIT, 300);

/** Count one tool call. Returns false when today's limit is already used up. */
export async function takeConnectorCall(uid: string): Promise<boolean> {
  const today = serverToday();
  const ref = adminDb().doc(`users/${uid}/usage/${today}`);
  // A transaction = read and write as one step, so two calls at once can't both take the last one
  return adminDb().runTransaction(async (transaction) => {
    const used = ((await transaction.get(ref)).get("connectorCalls") as number | undefined) ?? 0;
    if (used >= CONNECTOR_DAILY_LIMIT) return false;
    transaction.set(ref, { connectorCalls: FieldValue.increment(1), date: today }, { merge: true });
    return true;
  });
}
