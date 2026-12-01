import { addDays } from "@/lib/dates";
import type { FocusSession } from "@/lib/timer";

/*
  Small calculations for the dashboard (and later the Stats page).
*/

/** Minutes focused on one day. */
export function focusMinutesOn(sessions: FocusSession[], dateKey: string): number {
  return sessions
    .filter((session) => session.dateKey === dateKey)
    .reduce((sum, session) => sum + session.minutes, 0);
}

/**
 * Study streak: how many days in a row (ending today or yesterday) had at
 * least one focus session. Ending "yesterday" still counts, so the streak
 * doesn't show 0 in the morning before you've studied.
 */
export function focusStreak(sessions: FocusSession[], today: string): number {
  // A Set holds each value once and answers "is X in here?" instantly — like HashSet in Java
  const studyDays = new Set(sessions.map((session) => session.dateKey));

  let day = studyDays.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (studyDays.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** "2026-12-01" → "Tuesday, 1 December" */
export function formatLongDate(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

// ---------- Stats page ----------

export type StatsRange = "week" | "month" | "semester";
export const statsRangeDays: Record<StatsRange, number> = { week: 7, month: 30, semester: 120 };
export const statsRangeLabels: Record<StatsRange, string> = { week: "Week", month: "Month", semester: "Semester" };

/** The date keys of the last `count` days, oldest first, ending today. */
export function lastDays(today: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(today, i - (count - 1)));
}

/** Focus minutes for each of the given days. */
export function focusPerDay(sessions: FocusSession[], days: string[]): { day: string; value: number }[] {
  return days.map((day) => ({ day, value: focusMinutesOn(sessions, day) }));
}

/** Focus minutes per subject between two dates (inclusive), biggest first. */
export function focusBySubject(sessions: FocusSession[], from: string, to: string): { subject: string; minutes: number }[] {
  // A Map is a dictionary (like HashMap in Java): subject → total minutes
  const totals = new Map<string, number>();
  for (const session of sessions) {
    if (session.dateKey < from || session.dateKey > to) continue;
    const subject = session.subject.trim() || "No subject";
    totals.set(subject, (totals.get(subject) ?? 0) + session.minutes);
  }
  return [...totals.entries()].map(([subject, minutes]) => ({ subject, minutes })).sort((a, b) => b.minutes - a.minutes);
}

/** Sum of review counts between two dates, and the share remembered (null if no reviews). */
export function reviewTotals(days: { id: string; reviews: number; remembered: number }[], from: string, to: string) {
  const inRange = days.filter((day) => day.id >= from && day.id <= to);
  const reviews = inRange.reduce((sum, day) => sum + day.reviews, 0);
  const remembered = inRange.reduce((sum, day) => sum + day.remembered, 0);
  return { reviews, accuracy: reviews === 0 ? null : remembered / reviews };
}

/** The longest run of consecutive study days ever (for "best streak"). */
export function bestStreak(dayKeys: string[]): number {
  const sorted = [...new Set(dayKeys)].sort();
  let best = 0;
  let current = 0;
  let previous: string | null = null;
  for (const day of sorted) {
    current = previous !== null && addDays(previous, 1) === day ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  }
  return best;
}
