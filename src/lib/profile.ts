import type { FieldId } from "@/config/fields";

/*
  The user's profile, filled in during onboarding and editable in Settings.
  Stored in Firestore at users/{uid}/settings/profile.
*/

export type Goal = "semester" | "placements" | "competitive" | "learning";
export type ThemeChoice = "system" | "light" | "dark" | "forest" | "rain" | "game";

export type Profile = {
  name: string;
  university: string;
  attendanceRule: number; // minimum attendance in percent, e.g. 75 (any number the user types)
  field: FieldId;
  course: string; // e.g. "B.Tech CSE (AIML)"
  year: string; // e.g. "2nd year"
  goal: Goal;
  theme: ThemeChoice;
  onboardingDone: boolean;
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

export const themeLabels: Record<ThemeChoice, string> = {
  system: "Match my device",
  light: "Light",
  dark: "Dark",
  forest: "Forest",
  rain: "Rain",
  game: "Game",
};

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
