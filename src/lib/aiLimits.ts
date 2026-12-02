/*
  The AI request limits as plain rules (no database), so they're easy to test.
  Guests ("Try the demo") get a few requests each AND share one daily total:
  anyone can make a new guest account, so a per-guest limit alone stops nobody.
*/
export type Limits = { user: number; guest: number; allGuests: number };

/** A whole number from a setting; anything unreadable or negative becomes the default (never "unlimited"). */
export function limitFrom(setting: string | undefined, fallback: number): number {
  if (setting === undefined || setting.trim() === "") return fallback;
  const value = Number(setting);
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

/** How many requests are left, given what's been used today. */
export function requestsLeft(isGuest: boolean, usedByThem: number, usedByAllGuests: number, limits: Limits): number {
  if (!isGuest) return Math.max(0, limits.user - usedByThem);
  return Math.max(0, Math.min(limits.guest - usedByThem, limits.allGuests - usedByAllGuests));
}
