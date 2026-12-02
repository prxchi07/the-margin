import type { SceneId } from "@/config/fieldSkins";
import type { AttendanceSummary } from "@/lib/attendance";
import { nextExam, type Subject } from "@/lib/subjects";
import { allTopics, progress } from "@/lib/syllabus";
import { isOverdue, type Task } from "@/lib/tasks";
import type { FocusSession } from "@/lib/timer";
import { focusMinutesOn, focusPerDay, focusStreak, lastDays } from "@/lib/stats";

/*
  Your progress as a few simple numbers that ANY 3D scene can draw in its own
  way: the same "coverage" is a taller skyline, a growing plant or a lit-up
  neural network. No three.js here, so it's easy to test.
*/

export const FOCUS_GOAL_MINUTES = 120; // a full "focus" signal; above this stays at 1
const PRESSURE_DAYS = 14; // an exam starts to build pressure this many days before

export type SceneSubject = { id: string; name: string; coverage: number; level: AttendanceSummary["level"] };

export type SceneData = {
  balance: number; // -1 (attendance in trouble) … 1 (comfortably safe)
  bars: number[]; // the last 7 days of focus minutes
  streak: number; // days in a row
  minutes: number; // focus minutes today
  focus: number; // 0…1: today's minutes against the goal
  coverage: number; // 0…1: syllabus topics done
  hasTopics: boolean; // false = no syllabus yet, so coverage means nothing
  tasksDone: number; // finished today
  tasksLeft: number; // due today or overdue, still open
  pressure: number; // 0…1: how close the next exam is
  examDays: number | null; // days until it
  cardsDue: number;
  subjects: SceneSubject[];
};

export type SceneInput = {
  today: string;
  subjects: Subject[];
  attendance: { subject: Subject; summary: AttendanceSummary }[];
  tasks: Task[];
  sessions: FocusSession[];
  cardsDue: number;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function buildSceneData({ today, subjects, attendance, tasks, sessions, cardsDue }: SceneInput): SceneData {
  const minutes = focusMinutesOn(sessions, today);
  const topics = subjects.flatMap((subject) => allTopics(subject.syllabus));
  const examDays = subjects
    .map((subject) => nextExam(subject, today)?.daysLeft)
    .filter((days): days is number => days !== undefined)
    .sort((a, b) => a - b)[0] ?? null;
  // Average distance from each subject's own minimum; 15 points away counts as fully safe (or fully in trouble)
  const gaps = attendance.map(({ summary }) => ((summary.percent ?? 0) - summary.rule) / 15);
  const averageGap = gaps.length === 0 ? 0 : gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
  return {
    balance: clamp(averageGap, -1, 1),
    bars: focusPerDay(sessions, lastDays(today, 7)).map((day) => day.value),
    streak: focusStreak(sessions, today),
    minutes,
    focus: clamp(minutes / FOCUS_GOAL_MINUTES, 0, 1),
    coverage: topics.length === 0 ? 0 : progress(topics),
    hasTopics: topics.length > 0,
    tasksDone: tasks.filter((task) => task.done && task.completedAt !== null && localDay(task.completedAt) === today).length,
    tasksLeft: tasks.filter((task) => !task.done && task.dueDate !== null && (task.dueDate === today || isOverdue(task, today))).length,
    pressure: examDays === null ? 0 : clamp(1 - examDays / PRESSURE_DAYS, 0, 1),
    examDays,
    cardsDue,
    subjects: subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      coverage: progress(allTopics(subject.syllabus)) || 0,
      level: attendance.find((entry) => entry.subject.id === subject.id)?.summary.level ?? "none",
    })),
  };
}

/** The local calendar day of a saved timestamp (the first 10 letters of it would be the UTC day). */
function localDay(iso: string): string {
  const date = new Date(iso);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

// ---------- what the scene is showing, in words ----------

/** A little sample used where there is no real data (the preview in Settings). */
export const SAMPLE_SCENE: SceneData = {
  balance: 0.4, bars: [30, 50, 20, 75, 60, 90, 70], streak: 4, minutes: 70, focus: 0.6, coverage: 0.55, hasTopics: true, tasksDone: 3, tasksLeft: 2,
  pressure: 0.4, examDays: 8, cardsDue: 5,
  subjects: [0.9, 0.35, 0.6, 0.2, 0.75].map((coverage, i) => ({ id: String(i), name: `Subject ${i + 1}`, coverage, level: i === 1 ? "low" : "safe" })),
};

type Signal = "focus" | "coverage" | "streak" | "tasksDone" | "tasksLeft" | "pressure" | "cardsDue" | "balance" | "bars" | "subjects" | "low";

/** For each scene: which signal each moving part draws. Used for the caption under the scene. */
const sceneParts: Record<SceneId, [part: string, signal: Signal][]> = {
  datacenter: [["Commits", "streak"], ["Code lines", "tasksDone"], ["Server lights", "coverage"]],
  clinic: [["Heartbeat", "pressure"], ["DNA rungs", "coverage"], ["Capsules", "cardsDue"]],
  courtroom: [["Scales", "balance"], ["Case files", "tasksLeft"]],
  market: [["Candles", "bars"], ["Coins", "streak"]],
  boardroom: [["Chart", "bars"], ["Dart", "focus"]],
  laboratory: [["Electron speed", "focus"], ["Nucleus", "streak"]],
  studio: [["Paints", "tasksDone"], ["Picture", "coverage"]],
  desk: [["Bulb", "focus"], ["Lines", "tasksDone"]],
  neural: [["Lit neurons", "coverage"], ["Pulses", "focus"]],
  chip: [["Lit traces", "coverage"], ["Signal speed", "focus"], ["LEDs", "streak"]],
  gears: [["Gear speed", "focus"], ["Gauge", "coverage"]],
  skyline: [["Buildings", "subjects"], ["Red windows", "low"]],
  cosmos: [["Planets", "subjects"], ["Red planets", "low"], ["Sun", "focus"], ["Comet", "pressure"]],
  garden: [["Plants", "subjects"], ["Red leaves", "low"], ["Sun", "focus"]],
};

/** One signal as words; null when there is nothing true to say yet. */
function describe(signal: Signal, d: SceneData): string | null {
  switch (signal) {
    case "focus": return `${Math.round(d.minutes)} min today`;
    case "coverage": return d.hasTopics ? `${Math.round(d.coverage * 100)}% of syllabus` : null;
    case "streak": return `${d.streak}-day streak`;
    case "tasksDone": return `${d.tasksDone} done today`;
    case "tasksLeft": return `${d.tasksLeft} still due`;
    case "pressure": return d.examDays === null ? null : d.examDays === 0 ? "exam today" : `exam in ${d.examDays} ${d.examDays === 1 ? "day" : "days"}`;
    case "cardsDue": return `${d.cardsDue} cards due`;
    case "balance": return d.subjects.every((s) => s.level === "none") ? null : d.balance < 0 ? "attendance below minimum on average" : "attendance above minimum on average";
    case "low": {
      const low = d.subjects.filter((s) => s.level === "low").length;
      return low === 0 ? null : `${low} below minimum attendance`;
    }
    case "bars": return "your last 7 days of focus";
    case "subjects": return d.subjects.length === 0 ? null : "your subjects, by syllabus done";
  }
}

export function sceneCaption(scene: SceneId, data: SceneData): string[] {
  return sceneParts[scene].flatMap(([part, signal]) => {
    const words = describe(signal, data);
    return words === null ? [] : [`${part}: ${words}`];
  });
}
