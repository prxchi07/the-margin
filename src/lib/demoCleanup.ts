/*
  When is a demo (guest) account finished with? Plain rules, so they can be
  tested: this decides what gets DELETED, so anything doubtful means "keep".
*/
export type AccountFacts = {
  email?: string;
  phoneNumber?: string;
  providerCount: number; // linked sign-ins (Google…); a guest has none
  lastUsedAt: number | null; // from Firebase Auth, in ms; null = unknown
};
export type DemoVisit = { lastSeenAt: number; endedAt: number | null } | null; // from the open demo page; null = never reported

const MINUTE = 60_000;
export const ENDED_GRACE_MS = 10 * MINUTE; // closing and reloading look the same: wait, in case they're back
export const SILENT_MS = 120 * MINUTE; // the page reports every 4 minutes while open
export const NEVER_SEEN_MS = 24 * 60 * MINUTE;

/** A throwaway account: no email, no phone, no linked sign-in of any kind. */
export function isGuestAccount(account: AccountFacts): boolean {
  return !account.email && !account.phoneNumber && account.providerCount === 0;
}

export function isFinished(account: AccountFacts, visit: DemoVisit, now: number): boolean {
  if (!isGuestAccount(account)) return false;
  if (visit === null) return account.lastUsedAt !== null && now - account.lastUsedAt > NEVER_SEEN_MS;
  if (now - visit.lastSeenAt > SILENT_MS) return true;
  return visit.endedAt !== null && visit.endedAt >= visit.lastSeenAt && now - visit.endedAt > ENDED_GRACE_MS;
}
