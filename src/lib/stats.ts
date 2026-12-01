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
