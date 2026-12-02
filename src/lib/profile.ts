import type { FieldId } from "@/config/fields";
import type { CustomLook } from "@/lib/look";

/*
  The user's profile, filled in during onboarding and editable in Settings.
  Stored in Firestore at users/{uid}/settings/profile.
*/

export type Goal = "semester" | "placements" | "competitive" | "learning";
// Themes live in one registry (src/config/themes.ts); the type comes from there
import type { ThemeChoice } from "@/config/themes";
import { themeIds, themes } from "@/config/themes";
export type { ThemeChoice };

export type Profile = {
  name: string;
  university: string;
  attendanceRule: number; // minimum attendance in percent, e.g. 75 (any number the user types)
  field: FieldId;
  branch?: string; // specialisation inside the field (src/config/branches.ts); "" = none
  look?: CustomLook; // your own look choices; missing parts come from the field
  course: string; // e.g. "B.Tech CSE (AIML)"
  year: string; // e.g. "2nd year"
  goal: Goal;
  theme: ThemeChoice;
  onboardingDone: boolean;
  tourDone?: boolean; // false = show the tour; missing (older accounts) or true = don't
  demo?: boolean; // true for "Try the demo" accounts (sample data)
};

export const DEFAULT_PROFILE: Profile = {
  name: "",
  university: "",
  attendanceRule: 75,
  field: "other",
  course: "",
  year: "",
  goal: "semester",
  theme: "system",
  onboardingDone: false,
};

// Universities with a known attendance rule. Picking one fills in the number;
// the user can still change it.
export const knownUniversities: { name: string; attendanceRule: number }[] = [
  { name: "Amity University", attendanceRule: 75 },
];

export const goalLabels: Record<Goal, string> = {
  semester: "Do well in semester exams",
  placements: "Prepare for placements",
  competitive: "Prepare for a competitive exam",
  learning: "Learn things properly",
};

export const themeLabels = Object.fromEntries(themeIds.map((id) => [id, themes[id].label])) as Record<ThemeChoice, string>;

/** "75", "80.5" → a valid percentage, or null if it isn't one. */
export function parseAttendanceRule(text: string): number | null {
  const value = Number(text);
  if (text.trim() === "" || Number.isNaN(value) || value <= 0 || value > 100) return null;
  return value;
}

/** First word of the name, for greetings: "Prachi Sharma" → "Prachi". */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}
