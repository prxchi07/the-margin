/*
  Date helpers. Due dates are stored as "YYYY-MM-DD" strings ("date keys")
  in the user's LOCAL time zone.

  Why not date.toISOString()? It converts to UTC. India is UTC+5:30, so at
  2 a.m. on 3 Dec in India, toISOString() still says 2 Dec — tasks would
  show up on the wrong day for 5.5 hours every night.

  A nice side effect of "YYYY-MM-DD": comparing two keys as strings gives the
  same answer as comparing the dates ("2026-11-30" < "2026-12-01").
*/

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0"); // getMonth() counts from 0
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

function fromDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day); // midnight, local time
}

export function addDays(dateKey: string, days: number): string {
  const date = fromDateKey(dateKey);
  date.setDate(date.getDate() + days); // JS handles month/year rollover (31 Dec + 1 → 1 Jan)
  return toDateKey(date);
}

/** Friendly label for a due date: "Today", "Tomorrow", "Yesterday" or "28 Nov". */
export function formatDueLabel(dateKey: string, today: string): string {
  if (dateKey === today) return "Today";
  if (dateKey === addDays(today, 1)) return "Tomorrow";
  if (dateKey === addDays(today, -1)) return "Yesterday";
  return fromDateKey(dateKey).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
