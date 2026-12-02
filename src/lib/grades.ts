/*
  Grades and CGPA — plain maths, no UI.

  Each subject has ASSESSMENTS (class tests, assignments, end-term…). Each one
  has a weight: its share of the final 100 marks. Example (Amity-style):
    Attendance 5 + Class test 15 + Assignment 5 + Quiz/viva 5 + End-term 70 = 100

  From the marks you've got so far we can work out:
    earned   = Σ (scored / maxMarks) × weight      over the assessments with a score
    remaining = Σ weight                            over the assessments still to come
    needed% on the rest for a grade = (gradeMin − earned) / remaining × 100

  SGPA = Σ (credits × grade points) / Σ credits    (a weighted average)
  CGPA = the same weighted average over all semesters' credits
*/

export type Assessment = {
  id: string;
  name: string;
  maxMarks: number; // the paper's own maximum, e.g. 70 for an end-term out of 70
  weight: number; // share of the final 100, e.g. 70
  scored: number | null; // null = not happened yet
};

export type GradeBand = { grade: string; points: number; minPercent: number };

export type PastSemester = { id: string; label: string; sgpa: number; credits: number };

/** Stored at users/{uid}/settings/grades */
export type GradeSettings = { scale: GradeBand[]; pastSemesters: PastSemester[]; targetCgpa: number | null };

// A common 10-point scale. Universities differ: the user can edit it on the Grades page.
export const DEFAULT_GRADE_SCALE: GradeBand[] = [
  { grade: "O", points: 10, minPercent: 90 },
  { grade: "A+", points: 9, minPercent: 80 },
  { grade: "A", points: 8, minPercent: 70 },
  { grade: "B+", points: 7, minPercent: 60 },
  { grade: "B", points: 6, minPercent: 50 },
  { grade: "C", points: 5, minPercent: 45 },
  { grade: "P", points: 4, minPercent: 40 },
  { grade: "F", points: 0, minPercent: 0 },
];

export const DEFAULT_GRADE_SETTINGS: GradeSettings = { scale: DEFAULT_GRADE_SCALE, pastSemesters: [], targetCgpa: null };

/** An Amity-style evaluation scheme to start from (check it against your own course). */
export function amityTemplate(makeId: () => string): Assessment[] {
  return [
    { id: makeId(), name: "Attendance", maxMarks: 5, weight: 5, scored: null },
    { id: makeId(), name: "Class test", maxMarks: 15, weight: 15, scored: null },
    { id: makeId(), name: "Assignment", maxMarks: 5, weight: 5, scored: null },
    { id: makeId(), name: "Quiz / viva", maxMarks: 5, weight: 5, scored: null },
    { id: makeId(), name: "End-term", maxMarks: 70, weight: 70, scored: null },
  ];
}

export function totalWeight(assessments: Assessment[]): number {
  return assessments.reduce((sum, a) => sum + a.weight, 0);
}

/** Marks earned so far, out of 100 (only assessments that have a score). */
export function earned(assessments: Assessment[]): number {
  return assessments
    .filter((a) => a.scored !== null && a.maxMarks > 0)
    .reduce((sum, a) => sum + ((a.scored ?? 0) / a.maxMarks) * a.weight, 0);
}

/** Weight of the assessments that haven't happened yet. */
export function remainingWeight(assessments: Assessment[]): number {
  return assessments.filter((a) => a.scored === null).reduce((sum, a) => sum + a.weight, 0);
}

/** Your percentage on what's been marked so far, or null if nothing is marked. */
export function percentSoFar(assessments: Assessment[]): number | null {
  const doneWeight = totalWeight(assessments) - remainingWeight(assessments);
  return doneWeight === 0 ? null : (earned(assessments) / doneWeight) * 100;
}

/**
 * Projected final percentage if you keep scoring like you have so far
 * (or `assumePercent` on the rest, if given). Null when nothing is marked yet.
 */
export function projectedPercent(assessments: Assessment[], assumePercent?: number): number | null {
  const soFar = percentSoFar(assessments);
  const rate = assumePercent ?? soFar;
  if (rate === null) return null;
  const total = totalWeight(assessments);
  if (total === 0) return null;
  return ((earned(assessments) + (remainingWeight(assessments) * rate) / 100) / total) * 100;
}

/** The band a percentage falls in (bands checked from the top). */
export function gradeFor(percent: number, scale: GradeBand[]): GradeBand {
  const sorted = [...scale].sort((a, b) => b.minPercent - a.minPercent);
  return sorted.find((band) => percent >= band.minPercent - 1e-9) ?? sorted[sorted.length - 1];
}

export type Requirement =
  | { status: "secured" } // already reached, whatever happens next
  | { status: "possible"; percentOnRest: number } // you need this % on the remaining assessments
  | { status: "impossible" } // can't reach it any more
  | { status: "unknown" }; // nothing left to score, and not reached

/** What you need on the remaining assessments to finish with at least `targetPercent` overall. */
export function requirementFor(assessments: Assessment[], targetPercent: number): Requirement {
  const total = totalWeight(assessments);
  if (total === 0) return { status: "unknown" };
  const target = (targetPercent / 100) * total; // in the same units as earned()
  const have = earned(assessments);
  const left = remainingWeight(assessments);
  if (have >= target - 1e-9) return { status: "secured" };
  if (left === 0) return { status: "impossible" };
  const percentOnRest = ((target - have) / left) * 100;
  return percentOnRest > 100 + 1e-9 ? { status: "impossible" } : { status: "possible", percentOnRest };
}

/** Weighted average of grade points by credits. Null if there are no credits. */
export function weightedGpa(items: { points: number; credits: number }[]): number | null {
  const credits = items.reduce((sum, item) => sum + item.credits, 0);
  if (credits === 0) return null;
  return items.reduce((sum, item) => sum + item.points * item.credits, 0) / credits;
}

/** CGPA over past semesters plus (optionally) the current one. */
export function cgpa(past: PastSemester[], current: { sgpa: number; credits: number } | null): number | null {
  const items = past.map((semester) => ({ points: semester.sgpa, credits: semester.credits }));
  if (current) items.push({ points: current.sgpa, credits: current.credits });
  return weightedGpa(items);
}

/** The SGPA you need this semester to reach a target CGPA, given past semesters. */
export function sgpaNeededFor(targetCgpa: number, past: PastSemester[], currentCredits: number): number | null {
  if (currentCredits <= 0) return null;
  const pastCredits = past.reduce((sum, s) => sum + s.credits, 0);
  const pastPoints = past.reduce((sum, s) => sum + s.sgpa * s.credits, 0);
  return (targetCgpa * (pastCredits + currentCredits) - pastPoints) / currentCredits;
}

/** 8.666 → "8.67" (GPAs are shown with two decimals) */
export function formatGpa(value: number | null): string {
  return value === null ? "—" : (Math.round(value * 100) / 100).toFixed(2);
}
