import { addDays, daysBetween } from "@/lib/dates";
import type { Subject } from "@/lib/subjects";

/*
  Revision planner: spread your unfinished syllabus topics over the days
  before each exam.

  The idea (a "greedy" algorithm — each step takes the locally best choice):
    - Every study day has a few slots (default 4 topics).
    - For each slot, pick the exam that is MOST behind: the one with the most
      open topics per study day left before it.
    - The day before an exam is kept for revising that subject.
    - Holidays still count as study days (you have more time, not less).
  Topics keep their syllabus order. Anything that can't fit is reported,
  so the plan never silently drops work.
*/

export type PlanTopic = { subjectId: string; subjectName: string; unitId: string; unitTitle: string; topicId: string; title: string };
export type PlanDay = { date: string; topics: PlanTopic[]; revise: { subjectId: string; subjectName: string; examLabel: string }[] };
export type Plan = { days: PlanDay[]; unscheduled: PlanTopic[]; examCount: number };

type ExamQueue = { subjectId: string; subjectName: string; examLabel: string; date: string; queue: PlanTopic[] };

/** The next exam for each subject (today or later) with the topics still open. */
function examQueues(subjects: Subject[], today: string, horizonDays: number): ExamQueue[] {
  const exams: ExamQueue[] = [];
  for (const subject of subjects) {
    const next = subject.examDates.filter((exam) => exam.date > today && daysBetween(today, exam.date) <= horizonDays).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    if (!next) continue;
    const queue = subject.syllabus.units.flatMap((unit) =>
      unit.topics
        .filter((topic) => !topic.done)
        .map((topic) => ({ subjectId: subject.id, subjectName: subject.name, unitId: unit.id, unitTitle: unit.title, topicId: topic.id, title: topic.title })),
    );
    exams.push({ subjectId: subject.id, subjectName: subject.name, examLabel: next.label, date: next.date, queue });
  }
  return exams.sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function buildPlan(subjects: Subject[], today: string, perDay = 4, horizonDays = 60): Plan {
  const exams = examQueues(subjects, today, horizonDays);
  if (exams.length === 0) return { days: [], unscheduled: [], examCount: 0 };

  const lastExam = exams[exams.length - 1].date;
  const days: PlanDay[] = [];

  for (let date = today; date < lastExam; date = addDays(date, 1)) {
    const day: PlanDay = { date, topics: [], revise: [] };
    // The day before an exam is for revising that subject
    for (const exam of exams) {
      if (addDays(date, 1) === exam.date) day.revise.push({ subjectId: exam.subjectId, subjectName: exam.subjectName, examLabel: exam.examLabel });
    }
    // Revision days get fewer new topics
    const slots = Math.max(0, perDay - day.revise.length * 2);
    for (let slot = 0; slot < slots; slot++) {
      // Study days left before each exam's revision day, counting today
      const candidates = exams
        .filter((exam) => exam.queue.length > 0 && daysBetween(date, exam.date) >= 2)
        .map((exam) => ({ exam, pressure: exam.queue.length / Math.max(1, daysBetween(date, exam.date) - 1) }));
      if (candidates.length === 0) break;
      // Most behind first; ties go to the sooner exam
      candidates.sort((a, b) => b.pressure - a.pressure || (a.exam.date < b.exam.date ? -1 : 1));
      const next = candidates[0].exam.queue.shift();
      if (next) day.topics.push(next);
    }
    if (day.topics.length > 0 || day.revise.length > 0) days.push(day);
  }

  const unscheduled = exams.flatMap((exam) => exam.queue);
  return { days, unscheduled, examCount: exams.length };
}

/** The plan entry for one date, if any. */
export function planFor(plan: Plan, date: string): PlanDay | null {
  return plan.days.find((day) => day.date === date) ?? null;
}

/** Weeks of a month for a calendar grid, Monday first. Days outside the month are null. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const pad = (n: number) => String(n).padStart(2, "0");
  const first = `${year}-${pad(month)}-01`;
  const daysInMonth = new Date(year, month, 0).getDate(); // day 0 of the next month = last day of this one
  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7; // JS Sunday=0 → Monday=0
  const cells: (string | null)[] = [...Array<null>(firstWeekday).fill(null)];
  for (let day = 0; day < daysInMonth; day++) cells.push(addDays(first, day));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
