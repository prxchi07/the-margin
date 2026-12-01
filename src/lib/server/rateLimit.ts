import "server-only";

/*
  A simple daily limit per user, so nobody (or no bug) can burn through the
  AI quota.

  LIMITATION (on purpose, for now): the counts live in this server's memory,
  so they reset when the server restarts and aren't shared between several
  server instances. Good enough for development and a small user group.
  The proper version stores counts in Firestore's `usage` collection (which
  the security rules already make read-only for users) — that needs the
  Firebase Admin SDK on the server, planned for when we deploy.
*/

// Shared by every AI feature (import, flashcards, assistant). Change with AI_DAILY_LIMIT in .env.local.
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 30);

// Key: "uid:YYYY-MM-DD" (UTC day) → number of requests made
const counts = new Map<string, number>();

function todayKey(uid: string): string {
  const day = new Date().toISOString().slice(0, 10); // UTC is fine here: it's only a reset boundary
  return `${uid}:${day}`;
}

/** How many requests are left today, without using one. */
export function remainingQuota(uid: string): number {
  return Math.max(0, DAILY_LIMIT - (counts.get(todayKey(uid)) ?? 0));
}

/** Count one request. Returns false if the user is already at today's limit. */
export function takeDailyQuota(uid: string): { allowed: boolean; remaining: number } {
  const key = todayKey(uid);
  const used = counts.get(key) ?? 0;
  if (used >= DAILY_LIMIT) return { allowed: false, remaining: 0 };
  counts.set(key, used + 1);
  return { allowed: true, remaining: DAILY_LIMIT - used - 1 };
}
