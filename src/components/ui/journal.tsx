/*
  Small "paper" pieces used across The Margin. All colours are tokens, so
  they follow the theme. None of these need the browser, so they're plain
  (server-compatible) components.
*/

import { subjectInk } from "@/lib/subjects";

type Children = { children: React.ReactNode; className?: string };

/** Small capitals label: "LEAD STORY", "TODAY'S LIST". */
export function Kicker({ children, className = "" }: Children) {
  return <p className={`kicker ${className}`}>{children}</p>;
}

/** A handwritten note in the margin (blue ink by default, red for warnings). */
export function HandNote({ children, className = "", tone = "ink" }: Children & { tone?: "ink" | "red" | "green" }) {
  const colour = tone === "red" ? "text-danger" : tone === "green" ? "text-success" : "text-accent";
  return <p className={`font-hand text-xl leading-snug ${colour} ${className}`}>{children}</p>;
}

/** A big serif number with a label above it, like a newspaper's figure box. */
export function BigFigure({ label, value, note, tone = "ink" }: { label: string; value: string; note?: string; tone?: "ink" | "red" | "green" }) {
  const colour = tone === "red" ? "text-danger" : tone === "green" ? "text-success" : "";
  return (
    <div>
      <Kicker>{label}</Kicker>
      <p className={`font-display text-5xl leading-none ${colour}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-text-muted">{note}</p>}
    </div>
  );
}

/**
 * A rubber stamp: a tilted circle with a number and a short label.
 * `tilt` keeps each stamp at its own angle (pass a different value per stamp).
 */
export function Stamp({ value, label, tone, tilt = -8, size = 64 }: { value: string; label: string; tone: "good" | "edge" | "bad" | "none"; tilt?: number; size?: number }) {
  const colour = { good: "text-success", edge: "text-warning", bad: "text-danger", none: "text-text-muted" }[tone];
  return (
    <span className={`stamp ${colour}`} style={{ width: size, height: size, transform: `rotate(${tilt}deg)` }}>
      <span className="text-base">{value}</span>
      <span className="mt-0.5 max-w-[80%] truncate text-[9px] font-medium uppercase tracking-wide">{label}</span>
    </span>
  );
}

/** A sticky note, a little crooked. */
export function StickyNote({ children, className = "", tilt = 1.5 }: Children & { tilt?: number }) {
  return (
    <div className={`sticky-note px-4 py-3 ${className}`} style={{ transform: `rotate(${tilt}deg)` }}>
      {children}
    </div>
  );
}

/** A section of the front page: kicker, then content; optional top rule. */
export function Column({ kicker, children, className = "" }: Children & { kicker: string }) {
  return (
    <section className={className}>
      <Kicker className="mb-2 border-b border-ink pb-1">{kicker}</Kicker>
      {children}
    </section>
  );
}

/** A stable small tilt (−3°…3°) from any text, so stamps and notes don't all lean the same way. */
export function tiltFor(text: string): number {
  let sum = 0;
  for (const char of text) sum = (sum + char.charCodeAt(0)) % 997;
  return (sum % 7) - 3;
}

/** A small coloured dot in the subject's ink colour, placed before its name. */
export function SubjectDot({ subjectId }: { subjectId: string }) {
  // The colour is a theme token (var(--ink-N)), so it follows light/dark themes
  return <span aria-hidden="true" className="mr-2 inline-block h-2.5 w-2.5 shrink-0 rounded-full align-middle" style={{ background: subjectInk(subjectId) }} />;
}
