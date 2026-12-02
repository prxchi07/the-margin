import { addDays, dayOfWeek } from "@/lib/dates";
import type { FocusSession } from "@/lib/timer";
import type { Task } from "@/lib/tasks";
import type { AttendanceRecord } from "@/lib/attendance";
import type { PracticeLog } from "@/lib/blocks";

/*
  The weekend edition: a summary of one week (Monday to Sunday), with a
  headline written from the numbers. Plain maths, so it's easy to test.
*/

export type WeekReport = {
  start: string; // Monday
  end: string; // Sunday
  focusMinutes: number;
  focusByDay: { day: string; minutes: number }[];
  bestDay: { day: string; minutes: number } | null;
  tasksDone: number;
  reviews: number;
  remembered: number;
  classesHeld: number;
  classesAttended: number;
  practiceDone: number;
  headline: string;
};

/** Monday of the week that contains `date`. */
export function weekStart(date: string): string {
  return addDays(date, -dayOfWeek(date));
}

export function weeklyReport(
  start: string,
  data: { sessions: FocusSession[]; tasks: Task[]; reviewDays: { id: string; reviews: number; remembered: number }[]; records: AttendanceRecord[]; practice: PracticeLog[] },
): WeekReport {
  const end = addDays(start, 6);
  const inWeek = (date: string | null) => date !== null && date >= start && date <= end;
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const focusByDay = days.map((day) => ({ day, minutes: data.sessions.filter((s) => s.dateKey === day).reduce((sum, s) => sum + s.minutes, 0) }));
  const focusMinutes = focusByDay.reduce((sum, d) => sum + d.minutes, 0);
  const best = focusByDay.reduce<{ day: string; minutes: number } | null>((top, d) => (d.minutes > 0 && (top === null || d.minutes > top.minutes) ? d : top), null);
  const weekReviews = data.reviewDays.filter((d) => inWeek(d.id));
  const weekRecords = data.records.filter((r) => inWeek(r.date) && r.status !== "cancelled");
  const report = {
    start,
    end,
    focusMinutes,
    focusByDay,
    bestDay: best,
    tasksDone: data.tasks.filter((t) => t.done && inWeek(t.completedAt?.slice(0, 10) ?? null)).length,
    reviews: weekReviews.reduce((sum, d) => sum + d.reviews, 0),
    remembered: weekReviews.reduce((sum, d) => sum + d.remembered, 0),
    classesHeld: weekRecords.length,
    classesAttended: weekRecords.filter((r) => r.status === "present").length,
    practiceDone: data.practice.filter((p) => inWeek(p.date)).reduce((sum, p) => sum + p.count, 0),
  };
  return { ...report, headline: weeklyHeadline(report) };
}

const DAY = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** "A six-hour week, best on Tuesday" — whatever the week's strongest number is. */
export function weeklyHeadline(r: Omit<WeekReport, "headline">): string {
  const hours = Math.round(r.focusMinutes / 60);
  if (r.focusMinutes >= 60 && r.bestDay) {
    return `A ${hours}-hour week, best on ${DAY[dayOfWeek(r.bestDay.day)]}`;
  }
  if (r.focusMinutes > 0) return `${r.focusMinutes} minutes of focus: a start to build on`;
  if (r.reviews > 0) return `${r.reviews} cards reviewed, no focus sessions logged`;
  if (r.tasksDone > 0) return `${r.tasksDone} tasks done this week`;
  return "A quiet week on the desk";
}
