import { daysBetween } from "@/lib/dates";
import type { Subject } from "@/lib/subjects";
import { nextExam } from "@/lib/subjects";
import type { AttendanceSummary } from "@/lib/attendance";
import { allTopics } from "@/lib/syllabus";

/*
  The dashboard's "lead story": a newspaper headline written from your own
  data, using simple rules (no AI — instant, free and predictable).

  The rules are checked in order of urgency; the first one that applies wins:
    1. An exam within 14 days with syllabus topics still open
    2. A subject below its attendance minimum
    3. Overdue tasks
    4. An exam within 14 days with no open topics (covered, or no syllabus added)
    5. A pile of flashcards due
    6. A subject right at the edge of its minimum
    7. Nothing urgent. It only claims what your data shows: with no classes
       marked it says nothing about attendance, and so on.
*/

export type LeadStory = {
  kicker: string; // small capitals above the headline
  headline: string;
  emphasis: string; // the italic second half of the headline ("" if none)
  summary: string; // one sentence underneath
  note: string; // a handwritten note in the margin
  tone: "urgent" | "warning" | "calm";
  href: string; // where "read more" goes
};

export type FrontPageInput = {
  today: string;
  subjects: Subject[];
  attendance: { subject: Subject; summary: AttendanceSummary }[];
  overdueTasks: number;
  hasTasks: boolean; // false = no tasks yet, so "nothing is overdue" would mean nothing
  cardsDue: number;
  focusStreak: number;
};

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** Newspapers spell out small numbers: 6 → "six", 14 → "14". */
export function spellNumber(n: number): string {
  return n >= 0 && n < NUMBER_WORDS.length ? NUMBER_WORDS[n] : String(n);
}

/** "one unit", "two units", "three classes" (words ending in s take "es") */
function plural(n: number, word: string): string {
  const ending = n === 1 ? "" : word.endsWith("s") ? "es" : "s";
  return `${spellNumber(n)} ${word}${ending}`;
}

/** "in six days", "tomorrow", "today" */
function whenText(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${spellNumber(days)} days`;
}

export function leadStory(input: FrontPageInput): LeadStory {
  const { today, subjects, attendance, overdueTasks, hasTasks, cardsDue, focusStreak } = input;

  // 1. Closest exam within two weeks that still has open topics
  const closeExams = subjects
    .map((subject) => ({ subject, exam: nextExam(subject, today) }))
    .filter((item) => item.exam !== null && item.exam.daysLeft <= 14)
    .map((item) => {
      const topics = allTopics(item.subject.syllabus);
      const openUnits = item.subject.syllabus.units.filter((unit) => unit.topics.some((topic) => !topic.done)).length;
      return { ...item, daysLeft: item.exam?.daysLeft ?? 0, topicCount: topics.length, openTopics: topics.filter((topic) => !topic.done).length, openUnits };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const exams = closeExams.filter((item) => item.openTopics > 0);
  if (exams.length > 0) {
    const { subject, exam, daysLeft, openTopics, openUnits } = exams[0];
    const perDay = Math.max(1, Math.ceil(openTopics / Math.max(1, daysLeft)));
    return {
      kicker: "Lead story",
      headline: `${subject.name} ${exam?.label.toLowerCase() || "exam"} ${whenText(daysLeft)},`,
      emphasis: `${plural(openUnits, "unit")} still open`,
      summary: `${plural(openTopics, "topic")} left to cover: about ${perDay} a day gets you there.`,
      note: daysLeft <= 2 ? "→ revise, don't learn new things now" : "→ start with the biggest unit tonight",
      tone: daysLeft <= 3 ? "urgent" : "warning",
      href: `/subjects/${subject.id}`,
    };
  }

  // 2. Below the attendance minimum (worst first)
  const low = attendance.filter((item) => item.summary.level === "low").sort((a, b) => (a.summary.percent ?? 0) - (b.summary.percent ?? 0));
  if (low.length > 0) {
    const { subject, summary } = low[0];
    const need = summary.mustAttend;
    return {
      kicker: "Attendance alert",
      headline: `${subject.name} attendance falls below ${summary.rule}%,`,
      emphasis: need === null ? "and can't recover this term" : `${plural(need, "class")} to recover`,
      summary: `${summary.attended} of ${summary.total} classes attended.${low.length > 1 ? ` ${plural(low.length - 1, "other subject")} also below the line.` : ""}`,
      note: need === null ? "→ talk to your faculty" : "→ don't miss the next ones",
      tone: "urgent",
      href: "/attendance",
    };
  }

  // 3. Overdue tasks
  if (overdueTasks > 0) {
    return {
      kicker: "Catching up",
      headline: `${capitalise(plural(overdueTasks, "task"))} past ${overdueTasks === 1 ? "its" : "their"} due date,`,
      emphasis: "clear the oldest first",
      summary: "Finish them or give them a new date, so today's list shows what's really due.",
      note: "→ 25 minutes on the oldest one",
      tone: "warning",
      href: "/tasks",
    };
  }

  // 4. A close exam with nothing left open (rule 1 took the others)
  if (closeExams.length > 0) {
    const { subject, exam, daysLeft, topicCount } = closeExams[0];
    const covered = topicCount > 0;
    return {
      kicker: "Exam ahead",
      headline: `${subject.name} ${exam?.label.toLowerCase() || "exam"} ${whenText(daysLeft)},`,
      emphasis: covered ? "syllabus covered" : "no syllabus added yet",
      summary: covered ? "Every topic is ticked off, so spend the time revising and practising." : "Add its topics and this page can plan your revision.",
      note: covered ? "→ try a past paper" : "→ import the syllabus",
      tone: "warning",
      href: `/subjects/${subject.id}`,
    };
  }

  // 5. Lots of flashcards due
  if (cardsDue >= 10) {
    return {
      kicker: "Review desk",
      headline: `${capitalise(spellNumber(cardsDue))} flashcards waiting,`,
      emphasis: "a short review keeps them fresh",
      summary: "Reviewing due cards is quicker than relearning them after they fade.",
      note: "→ clear them before new ones",
      tone: "calm",
      href: "/flashcards",
    };
  }

  // 6. Right at the edge of the minimum
  const edge = attendance.find((item) => item.summary.level === "edge");
  if (edge) {
    return {
      kicker: "Attendance watch",
      headline: `${edge.subject.name} on the edge at ${Math.floor(edge.summary.percent ?? 0)}%,`,
      emphasis: "no bunks left",
      summary: `Missing the next class takes you below ${edge.summary.rule}%.`,
      note: "→ don't skip this week",
      tone: "warning",
      href: "/attendance",
    };
  }

  // 7. Nothing urgent: list only the things we can actually see
  const facts: string[] = [];
  if (subjects.some((subject) => nextExam(subject, today) !== null)) facts.push("no exams in the next two weeks");
  if (attendance.length > 0) facts.push("every marked subject is above its minimum");
  if (hasTasks) facts.push("nothing is overdue");
  if (facts.length === 0) {
    return {
      kicker: "Getting started",
      headline: "A fresh page,",
      emphasis: "ready for your first entries",
      summary: "Add classes, exam dates or tasks, and this page will start reporting on them.",
      note: "→ your timetable is a good start",
      tone: "calm",
      href: "/attendance",
    };
  }
  return {
    kicker: "All clear",
    headline: focusStreak > 1 ? `${capitalise(spellNumber(focusStreak))} days in a row,` : "Nothing urgent on the desk,",
    emphasis: focusStreak > 1 ? "keep the streak going" : "a good day to get ahead",
    summary: `${capitalise(facts.join("; "))}.`,
    note: "→ pick one topic and go deep",
    tone: "calm",
    href: "/focus",
  };
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The newspaper's issue number: the day of the year (1 Jan = No. 1). */
export function issueNumber(today: string): number {
  return daysBetween(`${today.slice(0, 4)}-01-01`, today) + 1;
}
