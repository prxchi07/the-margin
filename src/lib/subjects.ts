import { daysBetween } from "@/lib/dates";
import type { Syllabus } from "@/lib/syllabus";
import { EMPTY_SYLLABUS } from "@/lib/syllabus";
import type { Assessment } from "@/lib/grades";

/*
  Subjects. Each one also stores its attendance COUNTERS (attended,
  totalClasses), so pages can show percentages without reading every
  attendance record. The counters are only ever changed with Firestore's
  increment() alongside a record (see useAttendanceActions), never by
  saving the whole subject — that would risk overwriting a newer count.
*/

export type ExamDate = { id: string; label: string; date: string };

export type Subject = {
  id: string;
  name: string;
  code: string;
  credits: number | null;
  faculty: string;
  minAttendance: number | null; // this subject's own rule in percent; null = use the profile's rule
  attended: number;
  totalClasses: number;
  examDates: ExamDate[];
  syllabus: Syllabus;
  assessments?: Assessment[]; // marks for the Grades page (missing on older subjects = none yet)
  createdAt: string;
  semesterId?: string; // which semester it belongs to (missing = the first one, see lib/semesters.ts)
};

export type NewSubjectInput = Pick<Subject, "name" | "code" | "credits" | "faculty" | "minAttendance">;

export function createSubject(input: NewSubjectInput): Subject {
  return {
    ...input,
    id: crypto.randomUUID(),
    name: input.name.trim(),
    code: input.code.trim(),
    faculty: input.faculty.trim(),
    attended: 0,
    totalClasses: 0,
    examDates: [],
    syllabus: EMPTY_SYLLABUS,
    createdAt: new Date().toISOString(),
  };
}

/** The soonest exam that's today or later, with days left — or null. */
export function nextExam(subject: Subject, today: string): (ExamDate & { daysLeft: number }) | null {
  const upcoming = subject.examDates
    .filter((exam) => exam.date >= today)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (upcoming.length === 0) return null;
  return { ...upcoming[0], daysLeft: daysBetween(today, upcoming[0].date) };
}

/** "Today", "Tomorrow", "in 6 days" */
export function formatDaysLeft(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/** Subjects in a stable order: alphabetical by name. */
export function sortSubjects(subjects: Subject[]): Subject[] {
  return [...subjects].sort((a, b) => a.name.localeCompare(b.name));
}

/** The subject's own ink colour (one of six theme tokens), stable for its id. */
export function subjectInk(subjectId: string): string {
  let sum = 0;
  for (const char of subjectId) sum = (sum * 31 + char.charCodeAt(0)) % 9973;
  return `var(--ink-${(sum % 6) + 1})`;
}
