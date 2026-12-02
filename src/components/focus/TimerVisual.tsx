import TimerRing from "./TimerRing";
import type { TimerSkin } from "@/config/fieldSkins";

type TimerVisualProps = {
  visual: TimerSkin;
  progress: number; // 0 → 1
  isBreak: boolean;
  level: number; // focus session number
  children: React.ReactNode; // the clock
};

/*
  The focus timer's picture. Chosen by your field skin (terminal for
  engineering, heartbeat for medical…) unless the theme overrides it.
  All drawn with SVG/CSS and coloured by tokens (--field-1/2, accent…).
  Each picture is one small function below; any field or theme can use any.
*/
export default function TimerVisual({ visual, progress, isBreak, level, children }: TimerVisualProps) {
  const picture = (() => {
    switch (visual) {
      case "tree": return <GrowingTree progress={progress} isBreak={isBreak} />;
      case "xp": return <XpBar progress={progress} isBreak={isBreak} level={level} />;
      case "terminal": return <TerminalBar progress={progress} isBreak={isBreak} />;
      case "ecg": return <Heartbeat isBreak={isBreak} />;
      case "hourglass": return <Hourglass progress={progress} />;
      case "chart": return <RisingChart progress={progress} />;
      case "slides": return <Slides progress={progress} />;
      case "beaker": return <Beaker progress={progress} isBreak={isBreak} />;
      case "canvas": return <Canvas progress={progress} />;
      default: return null;
    }
  })();
  if (picture === null) return <TimerRing progress={progress} isBreak={isBreak}>{children}</TimerRing>;
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-3">
      {picture}
      <div className="flex flex-col items-center">{children}</div>
    </div>
  );
}

const fill = (isBreak: boolean) => (isBreak ? "var(--field-3)" : "var(--field-1)");

function GrowingTree({ progress, isBreak }: { progress: number; isBreak: boolean }) {
  const scale = 0.2 + 0.8 * progress; // grows from 20% to full size
  return (
    <svg width="180" height="170" viewBox="0 0 180 170" aria-hidden="true">
      <ellipse cx="90" cy="160" rx="60" ry="8" className="fill-surface-muted" />
      <g style={{ transform: `scale(${scale})`, transformOrigin: "90px 160px", transition: "transform 1s" }}>
        <rect x="84" y="95" width="12" height="65" rx="4" className="fill-warning" />
        <circle cx="90" cy="60" r="42" className={isBreak ? "fill-accent-soft" : "fill-success"} />
        <circle cx="60" cy="82" r="28" className={isBreak ? "fill-accent-soft" : "fill-success"} opacity="0.85" />
        <circle cx="120" cy="82" r="28" className={isBreak ? "fill-accent-soft" : "fill-success"} opacity="0.85" />
      </g>
    </svg>
  );
}

function XpBar({ progress, isBreak, level }: { progress: number; isBreak: boolean; level: number }) {
  const xp = Math.round(progress * 100);
  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between text-xs text-text-muted">
        <span>{isBreak ? "Resting" : `Level ${level}`}</span>
        <span>{xp} / 100 XP</span>
      </div>
      <div className="h-5 w-full border-2 border-border bg-surface-muted" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={xp}>
        <div className={`h-full ${isBreak ? "bg-success" : "bg-accent"}`} style={{ width: `${xp}%` }} />
      </div>
    </div>
  );
}

// $ focus --25m  ████████░░░░  (a progress bar made of block characters)
function TerminalBar({ progress, isBreak }: { progress: number; isBreak: boolean }) {
  const blocks = 24;
  const done = Math.round(progress * blocks);
  return (
    <div className="w-full rounded-control bg-screen px-4 py-3 font-mono text-sm text-screen-ink shadow-inner">
      <p>
        <span style={{ color: "var(--monitor-line)" }}>$</span> {isBreak ? "sleep --break" : "focus --deep-work"}
      </p>
      <p aria-hidden="true">
        <span style={{ color: "var(--field-1)" }}>{"█".repeat(done)}</span>
        <span className="opacity-30">{"░".repeat(blocks - done)}</span> {Math.round(progress * 100)}%
      </p>
      <p className="animate-pulse">▍</p>
    </div>
  );
}

// A live heart-monitor line (the line keeps drawing itself)
function Heartbeat({ isBreak }: { isBreak: boolean }) {
  return (
    <svg width="280" height="70" viewBox="0 0 280 70" aria-hidden="true" className="rounded-control bg-monitor">
      {/* the faint trace… */}
      <polyline points="0,35 40,35 48,15 56,55 64,35 110,35 118,10 126,60 134,35 180,35 188,15 196,55 204,35 250,35 258,10 266,60 274,35 280,35" fill="none" stroke="var(--monitor-line)" strokeWidth="1.5" opacity="0.25" />
      {/* …and the bright pulse moving along it */}
      <polyline
        className="ecg-line"
        points="0,35 40,35 48,15 56,55 64,35 110,35 118,10 126,60 134,35 180,35 188,15 196,55 204,35 250,35 258,10 266,60 274,35 280,35"
        fill="none"
        stroke={isBreak ? "var(--field-3)" : "var(--monitor-line)"}
        strokeWidth="2.5"
        style={{ animationDuration: isBreak ? "3.5s" : "2.2s" }} /* slower beat on a break */
      />
    </svg>
  );
}

// Sand moves from the top bulb to the bottom as the session goes on
function Hourglass({ progress }: { progress: number }) {
  const top = 60 * (1 - progress);
  const bottom = 60 * progress;
  return (
    <svg width="110" height="160" viewBox="0 0 110 160" aria-hidden="true">
      <rect x="15" y="4" width="80" height="8" rx="3" style={{ fill: "var(--field-1)" }} />
      <rect x="15" y="148" width="80" height="8" rx="3" style={{ fill: "var(--field-1)" }} />
      <path d="M25 12 L85 12 L60 80 L85 148 L25 148 L50 80 Z" fill="none" className="stroke-border" strokeWidth="3" />
      <clipPath id="hg-top"><path d="M25 12 L85 12 L55 80 Z" /></clipPath>
      <clipPath id="hg-bottom"><path d="M55 80 L85 148 L25 148 Z" /></clipPath>
      <rect x="20" y={80 - top} width="70" height={top} clipPath="url(#hg-top)" style={{ fill: "var(--field-3)" }} />
      <rect x="20" y={148 - bottom} width="70" height={bottom} clipPath="url(#hg-bottom)" style={{ fill: "var(--field-3)" }} />
      {progress < 1 && <line x1="55" y1="80" x2="55" y2="146" style={{ stroke: "var(--field-3)" }} strokeWidth="1.5" strokeDasharray="2 3" />}
    </svg>
  );
}

// A price line that climbs as you focus
function RisingChart({ progress }: { progress: number }) {
  const points = Array.from({ length: 13 }, (_, i) => {
    const x = i * 22;
    const wobble = Math.sin(i * 1.9) * 8;
    const y = 80 - (i / 12) * 60 * progress - wobble * progress;
    return `${x},${Math.max(8, y)}`;
  });
  const shown = points.slice(0, Math.max(2, Math.round(progress * 13)));
  return (
    <svg width="270" height="90" viewBox="0 0 270 90" aria-hidden="true">
      <line x1="0" y1="85" x2="270" y2="85" className="stroke-border" />
      <polyline points={shown.join(" ")} fill="none" style={{ stroke: "var(--field-1)" }} strokeWidth="3" strokeLinejoin="round" />
      <text x="268" y="14" textAnchor="end" className="fill-text-muted" fontSize="11">▲ {Math.round(progress * 100)}%</text>
    </svg>
  );
}

// A deck of slides; one more slide is "presented" every 20%
function Slides({ progress }: { progress: number }) {
  const current = Math.min(5, Math.floor(progress * 5) + 1);
  return (
    <div className="flex items-end gap-1.5" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          className="flex h-14 w-16 flex-col justify-end rounded-sm border border-border p-1.5"
          style={{ background: i < current ? "var(--field-1)" : "var(--surface-muted)", transform: i === current - 1 ? "translateY(-8px)" : undefined, transition: "transform .4s" }}
        >
          <div className="h-1 w-8 rounded bg-white/70" />
          <div className="mt-1 h-1 w-5 rounded bg-white/50" />
        </div>
      ))}
    </div>
  );
}

// A flask that fills up, with bubbles rising
function Beaker({ progress, isBreak }: { progress: number; isBreak: boolean }) {
  const level = 20 + 90 * progress;
  return (
    <svg width="120" height="150" viewBox="0 0 120 150" aria-hidden="true">
      <clipPath id="flask"><path d="M45 10 L45 55 L15 135 Q12 145 25 145 L95 145 Q108 145 105 135 L75 55 L75 10 Z" /></clipPath>
      <rect x="0" y={145 - level} width="120" height={level} clipPath="url(#flask)" style={{ fill: fill(isBreak), transition: "y 1s, height 1s" }} opacity="0.8" />
      {[30, 55, 80].map((x, i) => (
        <circle key={x} cx={x} cy="135" r={3 + i} className="bubble" clipPath="url(#flask)" fill="white" opacity="0.6" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
      <path d="M45 10 L45 55 L15 135 Q12 145 25 145 L95 145 Q108 145 105 135 L75 55 L75 10" fill="none" className="stroke-text" strokeWidth="3" />
      <line x1="38" y1="10" x2="82" y2="10" className="stroke-text" strokeWidth="3" />
    </svg>
  );
}

// Brush strokes appear on a canvas
function Canvas({ progress }: { progress: number }) {
  const strokes = [
    "M20 90 Q 60 40 110 80 T 200 60",
    "M30 110 Q 90 70 150 105 T 230 90",
    "M25 60 Q 80 20 140 50",
    "M60 125 Q 120 95 210 120",
  ];
  const shown = Math.ceil(progress * strokes.length);
  const colours = ["var(--field-1)", "var(--field-2)", "var(--field-3)", "var(--accent)"];
  return (
    <svg width="250" height="150" viewBox="0 0 250 150" aria-hidden="true">
      <rect x="5" y="5" width="240" height="140" rx="4" className="fill-surface stroke-border" strokeWidth="6" />
      {strokes.slice(0, shown).map((d, i) => (
        <path key={i} d={d} fill="none" stroke={colours[i]} strokeWidth="10" strokeLinecap="round" opacity="0.85" />
      ))}
    </svg>
  );
}
