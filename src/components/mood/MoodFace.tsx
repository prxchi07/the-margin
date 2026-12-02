import type { MoodLevel } from "@/config/moods";

// How far the mouth bends for each level: up (sad) to down (smile)
const mouths: Record<MoodLevel, string> = {
  1: "M13 29 Q20 22 27 29",
  2: "M13 28 Q20 25 27 28",
  3: "M13 27 L27 27",
  4: "M12 25 Q20 31 28 25",
  5: "M11 23 Q20 36 29 23 Z",
};

/** A small hand-drawn face for a mood. The colour comes from its surroundings (currentColor). */
export default function MoodFace({ level, size = 40 }: { level: MoodLevel; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="20" cy="20" r="17" />
      {level === 5 ? (
        <path d="M11 16 Q14 12 17 16 M23 16 Q26 12 29 16" />
      ) : (
        <path d="M14 15 v2.5 M26 15 v2.5" strokeWidth="3" />
      )}
      {level === 1 && <path d="M10 11 L16 13 M30 11 L24 13" strokeWidth="1.8" />}
      <path d={mouths[level]} fill={level === 5 ? "currentColor" : "none"} />
    </svg>
  );
}
