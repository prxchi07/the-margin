import type { TimerSkin } from "@/config/fieldSkins";

/*
  THEME REGISTRY — one entry per theme.
  Colours are design tokens in globals.css (:root[data-theme="…"]); this file
  holds everything else: the name, a preview swatch, a background effect, and
  optional overrides (timer picture, start-button words, page names).
  Anything a theme leaves out comes from your FIELD skin instead.
  Adding a theme = one entry here + one token block in globals.css.
*/

export const themeIds = ["system", "light", "dark", "forest", "rain", "game", "space", "ocean", "sakura", "cafe", "neon", "snow", "autumn", "terminal"] as const;
export type ThemeChoice = (typeof themeIds)[number]; // "system" | "light" | … (a type made from the list above)

export type ThemeBackdrop = "none" | "rain" | "forest" | "stars" | "waves" | "petals" | "steam" | "neon-grid" | "snow" | "leaves" | "scanlines";

export type ThemeEntry = {
  label: string;
  swatch: [string, string, string]; // page, paper, accent — only for the preview dots in Settings
  backdrop: ThemeBackdrop;
  timer?: TimerSkin; // overrides the field's timer picture
  startLabel?: string; // overrides the field's start-button words
  navLabels?: Record<string, string>; // page href → name in this theme
};

export const themes: Record<ThemeChoice, ThemeEntry> = {
  system: { label: "Match my device", swatch: ["#f4f0e6", "#211f1b", "#1f4a86"], backdrop: "none" },
  light: { label: "Paper", swatch: ["#f4f0e6", "#fbf8f0", "#1f4a86"], backdrop: "none" },
  dark: { label: "Night journal", swatch: ["#171613", "#211f1b", "#93b6e6"], backdrop: "none" },
  forest: { label: "Forest", swatch: ["#ecf0e4", "#f8faf2", "#2f6b3a"], backdrop: "forest", timer: "tree", startLabel: "Plant a session" },
  rain: { label: "Rain", swatch: ["#0e1726", "#15233a", "#8cc1f2"], backdrop: "rain" },
  game: {
    label: "Game",
    swatch: ["#1a1625", "#241f33", "#a98bff"],
    backdrop: "none",
    timer: "xp",
    startLabel: "Start quest",
    navLabels: { "/tasks": "Quests", "/focus": "Training", "/stats": "Scoreboard" },
  },
  space: { label: "Space", swatch: ["#070b1a", "#10162b", "#b9a6ff"], backdrop: "stars", startLabel: "Launch" },
  ocean: { label: "Ocean", swatch: ["#062a33", "#0b3a45", "#5fd4d0"], backdrop: "waves", startLabel: "Dive in" },
  sakura: { label: "Sakura", swatch: ["#fbf0f2", "#fff8f9", "#a23a5c"], backdrop: "petals" },
  cafe: { label: "Lo-fi café", swatch: ["#2a1f19", "#352820", "#e8b07f"], backdrop: "steam", startLabel: "Brew a session" },
  neon: { label: "Neon city", swatch: ["#0b0816", "#151027", "#ff4fd8"], backdrop: "neon-grid" },
  snow: { label: "Snow day", swatch: ["#eef3f8", "#fbfdff", "#2f5f9e"], backdrop: "snow" },
  autumn: { label: "Autumn", swatch: ["#f6eee2", "#fcf7ef", "#97491a"], backdrop: "leaves" },
  terminal: { label: "Terminal", swatch: ["#050a05", "#0b140b", "#5cff7a"], backdrop: "scanlines", timer: "terminal", startLabel: "./focus" },
};

/** The entry for a saved theme value (unknown values fall back to Paper). */
export function themeFor(theme: string): ThemeEntry {
  return themes[theme as ThemeChoice] ?? themes.light;
}

/** Kept for older callers: the theme's extras (timer, words, page names, backdrop). */
export function extrasFor(theme: string) {
  const entry = themeFor(theme);
  return { navLabels: entry.navLabels ?? {}, timer: entry.timer, startLabel: entry.startLabel, backdrop: entry.backdrop };
}
