"use client";

import { themeIds, themes } from "@/config/themes";
import type { ThemeChoice } from "@/config/themes";

type ThemePickerProps = {
  value: ThemeChoice;
  onPick: (theme: ThemeChoice) => void;
};

/*
  Every theme from the registry as a small card with a preview: the theme's
  page, paper and accent colours. (The swatch colours come from the registry,
  so a new theme shows up here automatically.)
*/
export default function ThemePicker({ value, onPick }: ThemePickerProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {themeIds.map((id) => {
        const [page, paper, accent] = themes[id].swatch;
        const selected = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            aria-pressed={selected}
            className={`flex items-center gap-2 rounded-control border p-2 text-left text-sm transition-transform hover:-translate-y-0.5 ${selected ? "border-accent bg-accent-soft" : "border-border"}`}
          >
            {/* A tiny "page": background, a paper card and an accent stripe */}
            <span aria-hidden="true" className="relative h-8 w-10 shrink-0 overflow-hidden rounded-sm border border-border" style={{ background: page }}>
              <span className="absolute inset-x-1.5 top-1.5 bottom-1 rounded-[2px]" style={{ background: paper }} />
              <span className="absolute bottom-2 left-2.5 h-1 w-4 rounded-full" style={{ background: accent }} />
            </span>
            <span className={selected ? "font-medium text-accent" : ""}>{themes[id].label}</span>
          </button>
        );
      })}
    </div>
  );
}
