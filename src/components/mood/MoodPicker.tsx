"use client";

import { moodLevels } from "@/config/moods";
import { useMoods } from "@/hooks/useStudyData";
import { changeMood, type MoodEntry } from "@/lib/mood";
import MoodFace from "./MoodFace";

type MoodPickerProps = { date: string; entry: MoodEntry | null; size?: number };

/** Five faces; one tap saves that day's mood. */
export default function MoodPicker({ date, entry, size = 40 }: MoodPickerProps) {
  const { saveMood } = useMoods();
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Mood">
      {moodLevels.map(({ level, label, colour }) => {
        const selected = entry?.level === level;
        return (
          <button
            key={level}
            type="button"
            aria-pressed={selected}
            onClick={() => saveMood(changeMood(entry, date, { level }, new Date().toISOString()))}
            style={{ color: colour }}
            className={`flex flex-col items-center gap-0.5 rounded-control px-1.5 py-1 text-[11px] transition-transform hover:-translate-y-0.5 ${selected ? "bg-surface-muted" : entry ? "opacity-45 hover:opacity-100" : ""}`}
          >
            <MoodFace level={level} size={size} />
            <span className="text-text">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
