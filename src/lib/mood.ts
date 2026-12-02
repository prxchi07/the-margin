import type { MoodLevel } from "@/config/moods";
import { addDays } from "@/lib/dates";

/*
  Mood tracker logic. One entry per day: users/{uid}/moods/{date}.
  PRIVATE: these entries are never added to what the AI assistant or
  connected AI apps can read (see studyContext.ts and studyActions.ts).
*/

export type MoodEntry = {
  id: string; // the date, so there can only be one per day
  date: string; // "YYYY-MM-DD"
  level: MoodLevel;
  tags: string[];
  sleep: number | null; // hours, roughly
  note: string;
  updatedAt: string;
};

/** Today's entry with some changes; creates one if there's none yet. */
export function changeMood(existing: MoodEntry | null, date: string, changes: Partial<MoodEntry>, now: string): MoodEntry {
  const base: MoodEntry = existing ?? { id: date, date, level: 3, tags: [], sleep: null, note: "", updatedAt: now };
  return { ...base, ...changes, id: date, date, updatedAt: now };
}

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const MIN_DAYS = 5; // on EACH side of a comparison, otherwise it's just chance
const MIN_GAP = 0.5; // smaller differences aren't worth mentioning

/**
 * Simple patterns from your own entries, e.g. mood on days with and without
 * focus. Only said when both sides have enough days and clearly differ, and
 * worded as "went together with": it can't know what caused what.
 */
export function moodPatterns(entries: MoodEntry[], focusMinutes: Map<string, number>): string[] {
  const patterns: string[] = [];
  const compare = (what: string, withIt: MoodEntry[], without: MoodEntry[]) => {
    if (withIt.length < MIN_DAYS || without.length < MIN_DAYS) return;
    const gap = average(withIt.map((e) => e.level)) - average(without.map((e) => e.level));
    if (Math.abs(gap) < MIN_GAP) return;
    patterns.push(`${what} went together with a ${gap > 0 ? "better" : "lower"} mood (${withIt.length} days compared with ${without.length}).`);
  };
  const focused = (e: MoodEntry) => (focusMinutes.get(e.date) ?? 0) >= 30;
  compare("Days with 30+ minutes of focus", entries.filter(focused), entries.filter((e) => !focused(e)));
  const slept = entries.filter((e) => e.sleep !== null);
  compare("7 or more hours of sleep", slept.filter((e) => (e.sleep ?? 0) >= 7), slept.filter((e) => (e.sleep ?? 0) < 7));
  for (const tag of new Set(entries.flatMap((e) => e.tags))) {
    compare(`Days marked “${tag}”`, entries.filter((e) => e.tags.includes(tag)), entries.filter((e) => !e.tags.includes(tag)));
  }
  return patterns.slice(0, 3);
}

/** True if at least 3 of the last 5 days were logged as 1 (rough), so a kind note is shown. */
export function needsKindness(entries: MoodEntry[], today: string): boolean {
  const from = addDays(today, -4);
  return entries.filter((e) => e.date >= from && e.date <= today && e.level === 1).length >= 3;
}
