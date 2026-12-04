import { DEFAULT_GRADE_SCALE, gradeFor, projectedPercent, weightedGpa, type GradeBand, type PastSemester } from "@/lib/grades";
import type { Subject } from "@/lib/subjects";

/*
  Semesters. Nothing is ever deleted when a new one starts: subjects keep a
  label (semesterId) and the app shows only the current semester's.
  Saved in users/{uid}/settings/semesters.
*/
export const FIRST_SEMESTER = "sem-1"; // subjects from before this feature have no label: they belong here

export type Semester = { id: string; name: string; startedAt: string; endedAt: string | null };
export type SemesterSettings = { current: string; list: Semester[] };
export const DEFAULT_SEMESTERS: SemesterSettings = { current: FIRST_SEMESTER, list: [] };

/** The semester something belongs to (no label = the first one). */
export function semesterOf(thing: { semesterId?: string }): string {
  return thing.semesterId || FIRST_SEMESTER;
}

export function nameOf(settings: SemesterSettings, id: string): string {
  return settings.list.find((semester) => semester.id === id)?.name ?? (id === FIRST_SEMESTER ? "First semester" : "Semester");
}

/** "Semester 3" → "Semester 4", "Sem 3" → "Sem 4"; anything else → "" (the person types it). */
export function nextName(name: string): string {
  const found = name.match(/^(.*?)(\d+)(\D*)$/);
  return found ? `${found[1]}${Number(found[2]) + 1}${found[3]}` : "";
}

/** A sensible name for the semester that's ending, from the profile's year (2nd year → Semester 3 or 4). */
export function guessName(settings: SemesterSettings, today: string): string {
  const known = settings.list.find((semester) => semester.id === settings.current)?.name;
  if (known) return known;
  return `Semester ending ${new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(new Date(`${today}T00:00:00`))}`;
}

export type SemesterResult = {
  sgpa: number | null;
  credits: number; // credits that count towards the SGPA
  missing: string[]; // subjects left out: no credits, or no marks yet
};

/** The semester's SGPA from projected marks (the same rule as the Grades page). */
export function semesterResult(subjects: Subject[], scale: GradeBand[] = DEFAULT_GRADE_SCALE): SemesterResult {
  const counted: { points: number; credits: number }[] = [];
  const missing: string[] = [];
  for (const subject of subjects) {
    const percent = projectedPercent(subject.assessments ?? []);
    if (percent === null || subject.credits === null) missing.push(subject.name);
    else counted.push({ points: gradeFor(percent, scale).points, credits: subject.credits });
  }
  return { sgpa: weightedGpa(counted), credits: counted.reduce((sum, item) => sum + item.credits, 0), missing };
}

/** Add or replace a semester in the CGPA list (matched by id, so ending a semester twice can't count it twice). */
export function withPastSemester(past: PastSemester[], entry: PastSemester): PastSemester[] {
  return [...past.filter((semester) => semester.id !== entry.id), entry];
}

/** Has the semester visibly finished? Every subject with exams has had its last one, and at least one had exams. */
export function looksFinished(subjects: Subject[], today: string): boolean {
  const lastExams = subjects.filter((s) => s.examDates.length > 0).map((s) => s.examDates.map((e) => e.date).sort().at(-1) ?? "");
  return lastExams.length > 0 && lastExams.every((date) => date < today);
}
