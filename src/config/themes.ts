import type { ThemeChoice } from "@/lib/profile";

/*
  Theme "packs": the colours live in globals.css (design tokens); this file
  holds the rest of what makes a theme feel different — words, the focus
  timer's visual and a background layer. Components ask for the current
  theme's extras instead of checking theme names everywhere.
*/

export type TimerVisual = "ring" | "tree" | "xp";

export type ThemeExtras = {
  navLabels: Record<string, string>; // page href → name in this theme
  timer: TimerVisual;
  startLabel: string; // the focus timer's Start button
  backdrop: "none" | "rain" | "forest";
};

const standard: ThemeExtras = { navLabels: {}, timer: "ring", startLabel: "Start", backdrop: "none" };

export const themeExtras: Record<ThemeChoice, ThemeExtras> = {
  system: standard,
  light: standard,
  dark: standard,
  forest: { navLabels: {}, timer: "tree", startLabel: "Plant a session", backdrop: "forest" },
  rain: { navLabels: {}, timer: "ring", startLabel: "Start", backdrop: "rain" },
  game: { navLabels: { "/tasks": "Quests", "/focus": "Training", "/stats": "Scoreboard" }, timer: "xp", startLabel: "Start quest", backdrop: "none" },
};

/** Extras for a saved theme value (unknown values fall back to the standard ones). */
export function extrasFor(theme: string): ThemeExtras {
  return themeExtras[theme as ThemeChoice] ?? standard;
}
