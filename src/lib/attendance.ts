/*
  Attendance maths — plain functions, no UI.

  r = the minimum attendance as a fraction (75% → 0.75)
  a = classes attended, t = classes held so far

  Can still skip:   the largest k with  a / (t + k) ≥ r   →  k = floor(a / r − t)
  Must attend:      the smallest n with (a + n) / (t + n) ≥ r  →  n = ceil((r·t − a) / (1 − r))

  EPSILON: computers store decimals like 0.8 slightly inaccurately, so
  4 / 0.8 might come out as 4.999999999 instead of 5. Nudging by a tiny
  amount before floor/ceil stops those near-misses from giving answers
  that are off by one.
*/

export type AttendanceStatus = "present" | "absent" | "cancelled";

export type AttendanceRecord = {
  id: string;
  subjectId: string;
  date: string; // "YYYY-MM-DD"
  status: AttendanceStatus;
  slotId: string | null; // the timetable slot it belongs to, or null for an extra class
  createdAt: string;
};

export type AttendanceLevel = "none" | "safe" | "edge" | "low";

export type AttendanceSummary = {
  attended: number;
  total: number;
  percent: number | null; // null when no classes have been held yet
  rule: number; // percent, e.g. 75
  canSkip: number;
  mustAttend: number | null; // null = can't reach the rule any more (only possible with a 100% rule)
  level: AttendanceLevel; // none = no data, safe = can skip, edge = at the limit, low = below it
};

const EPSILON = 1e-9;

/** How a record changes the counters: present counts as attended + held; absent as held; cancelled as nothing. */
export function countsFor(status: AttendanceStatus): { attended: number; total: number } {
  if (status === "present") return { attended: 1, total: 1 };
  if (status === "absent") return { attended: 0, total: 1 };
  return { attended: 0, total: 0 };
}

/** The subject's own rule if it has one, otherwise the user's general rule. */
export function effectiveRule(subjectRule: number | null, profileRule: number): number {
  return subjectRule ?? profileRule;
}

export function summarize(attended: number, total: number, rulePercent: number): AttendanceSummary {
  const r = rulePercent / 100;
  const percent = total === 0 ? null : (attended / total) * 100;
  const meetsRule = attended >= r * total - EPSILON;

  const canSkip = total === 0 ? 0 : Math.max(0, Math.floor(attended / r - total + EPSILON));

  let mustAttend: number | null = 0;
  if (!meetsRule) {
    // With a 100% rule, one absence can never be made up: (1 − r) would be 0
    mustAttend = r >= 1 ? null : Math.ceil((r * total - attended) / (1 - r) - EPSILON);
  }

  let level: AttendanceLevel = "safe";
  if (total === 0) level = "none";
  else if (!meetsRule) level = "low";
  else if (canSkip === 0) level = "edge";

  return { attended, total, percent, rule: rulePercent, canSkip, mustAttend, level };
}

/**
 * 74.9 → "74%". We round DOWN on purpose: rounding 74.6 up to "75%" would
 * look safe when you're actually below a 75% rule.
 */
export function formatPercent(percent: number | null): string {
  if (percent === null) return "–";
  return `${Math.floor(percent + EPSILON)}%`;
}

/** One plain sentence saying what to do. */
export function attendanceAdvice(summary: AttendanceSummary): string {
  const plural = (n: number) => (n === 1 ? "class" : "classes");
  switch (summary.level) {
    case "none":
      return "No classes recorded yet.";
    case "safe":
      return `You can skip ${summary.canSkip} more ${plural(summary.canSkip)} and stay above ${summary.rule}%.`;
    case "edge":
      return `On the edge: missing the next class takes you below ${summary.rule}%.`;
    case "low":
      return summary.mustAttend === null
        ? `You can't get back to ${summary.rule}% any more.`
        : `Attend the next ${summary.mustAttend} ${plural(summary.mustAttend)} to get back to ${summary.rule}%.`;
  }
}

export const statusLabels: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  cancelled: "Cancelled",
};

/** Tailwind classes for the level, using design tokens. */
export const levelStyles: Record<AttendanceLevel, { text: string; bar: string }> = {
  none: { text: "text-text-muted", bar: "bg-border" },
  safe: { text: "text-success", bar: "bg-success" },
  edge: { text: "text-warning", bar: "bg-warning" },
  low: { text: "text-danger", bar: "bg-danger" },
};
