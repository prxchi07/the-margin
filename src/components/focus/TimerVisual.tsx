import TimerRing from "./TimerRing";
import type { TimerVisual as Visual } from "@/config/themes";

type TimerVisualProps = {
  visual: Visual;
  progress: number; // 0 → 1
  isBreak: boolean;
  level: number; // focus session number, used as the "level" in the Game theme
  children: React.ReactNode; // the clock
};

/*
  The focus timer's picture, chosen by the theme:
    ring (standard) · a tree that grows (Forest) · an XP bar (Game).
  All drawn with SVG/CSS and coloured by design tokens.
*/
export default function TimerVisual({ visual, progress, isBreak, level, children }: TimerVisualProps) {
  if (visual === "tree") return <GrowingTree progress={progress} isBreak={isBreak}>{children}</GrowingTree>;
  if (visual === "xp") return <XpBar progress={progress} isBreak={isBreak} level={level}>{children}</XpBar>;
  return <TimerRing progress={progress} isBreak={isBreak}>{children}</TimerRing>;
}

function GrowingTree({ progress, isBreak, children }: { progress: number; isBreak: boolean; children: React.ReactNode }) {
  // The tree grows from 20% to full size as the session goes on
  const scale = 0.2 + 0.8 * progress;
  return (
    <div className="mx-auto flex flex-col items-center">
      <svg width="180" height="170" viewBox="0 0 180 170" aria-hidden="true">
        <ellipse cx="90" cy="160" rx="60" ry="8" className="fill-surface-muted" />
        {/* The whole tree (trunk + leaves) grows from the point where it meets the ground */}
        <g style={{ transform: `scale(${scale})`, transformOrigin: "90px 160px", transition: "transform 1s" }}>
          <rect x="84" y="95" width="12" height="65" rx="4" className="fill-warning" />
          <circle cx="90" cy="60" r="42" className={isBreak ? "fill-accent-soft" : "fill-success"} />
          <circle cx="60" cy="82" r="28" className={isBreak ? "fill-accent-soft" : "fill-success"} opacity="0.85" />
          <circle cx="120" cy="82" r="28" className={isBreak ? "fill-accent-soft" : "fill-success"} opacity="0.85" />
        </g>
      </svg>
      <div className="mt-2 flex flex-col items-center">{children}</div>
    </div>
  );
}

function XpBar({ progress, isBreak, level, children }: { progress: number; isBreak: boolean; level: number; children: React.ReactNode }) {
  const xp = Math.round(progress * 100);
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3">
      <div className="flex flex-col items-center">{children}</div>
      <div className="w-full">
        <div className="mb-1 flex justify-between text-xs text-text-muted">
          <span>{isBreak ? "Resting" : `Level ${level}`}</span>
          <span>{xp} / 100 XP</span>
        </div>
        <div className="h-5 w-full border-2 border-border bg-surface-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={xp}>
          <div className={`h-full ${isBreak ? "bg-success" : "bg-accent"}`} style={{ width: `${xp}%` }} />
        </div>
      </div>
    </div>
  );
}
