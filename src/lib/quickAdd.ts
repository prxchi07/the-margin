import { addDays, dayOfWeek } from "@/lib/dates";
import type { Priority } from "@/lib/tasks";

/*
  Quick add: understands a date and a priority typed at the END of a task,
  e.g. "Maths quiz friday high" → title "Maths quiz", due Friday, high priority.

  Only words at the end are read, so a task like "Low level design notes"
  keeps its title (the word "low" isn't at the end).

  Understood at the end (in any order):
    priority: high, urgent, !, low
    date:     today, tomorrow (tmrw), a weekday (mon…sunday) = the next one,
              next week, in N days, 15/12 (day/month)
    optional little words before a date: on, by, due
*/

export type QuickAddResult = { title: string; dueDate: string | null; priority: Priority | null };

const WEEKDAYS: Record<string, number> = {
  mon: 0, monday: 0, tue: 1, tues: 1, tuesday: 1, wed: 2, wednesday: 2,
  thu: 3, thur: 3, thurs: 3, thursday: 3, fri: 4, friday: 4, sat: 5, saturday: 5, sun: 6, sunday: 6,
};

/** The next date (after today) that falls on this weekday (0 = Monday). */
function nextWeekday(today: string, weekday: number): string {
  const ahead = (weekday - dayOfWeek(today) + 7) % 7 || 7; // "friday" said on a Friday means next Friday
  return addDays(today, ahead);
}

/** "15/12" → the next 15 December from today (this year, or next year if it has passed). */
function dayMonth(text: string, today: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})$/.exec(text);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const year = Number(today.slice(0, 4));
  const pad = (n: number) => String(n).padStart(2, "0");
  let date = `${year}-${pad(month)}-${pad(day)}`;
  if (date < today) date = `${year + 1}-${pad(month)}-${pad(day)}`;
  // Reject impossible dates like 31/02 (JavaScript would roll them into March)
  const check = new Date(Number(date.slice(0, 4)), month - 1, day);
  return check.getMonth() === month - 1 ? date : null;
}

export function parseQuickAdd(text: string, today: string): QuickAddResult {
  const words = text.trim().split(/\s+/);
  let dueDate: string | null = null;
  let priority: Priority | null = null;

  // Look at the last word(s) again and again until nothing more is recognised
  while (words.length > 1) {
    const last = words[words.length - 1].toLowerCase();

    if (priority === null && ["high", "urgent", "!", "!!"].includes(last)) {
      priority = "high";
      words.pop();
      continue;
    }
    if (priority === null && last === "low") {
      priority = "low";
      words.pop();
      continue;
    }

    if (dueDate === null) {
      let date: string | null = null;
      let used = 1; // how many words the date took up
      const previous = words[words.length - 2]?.toLowerCase();
      if (last === "today") date = today;
      else if (last === "tomorrow" || last === "tmrw") date = addDays(today, 1);
      else if (last in WEEKDAYS) date = nextWeekday(today, WEEKDAYS[last]);
      else if (last === "week" && previous === "next") {
        date = addDays(today, 7);
        used = 2;
      } else if ((last === "days" || last === "day") && words.length >= 4 && words[words.length - 3].toLowerCase() === "in") {
        const n = Number(previous);
        if (Number.isInteger(n) && n > 0 && n <= 365) {
          date = addDays(today, n);
          used = 3;
        }
      } else date = dayMonth(last, today);

      if (date !== null && words.length > used) {
        dueDate = date;
        words.splice(words.length - used, used); // remove the date words
        // Also drop a little word in front of it: "quiz on friday", "report by 15/12"
        const before = words[words.length - 1]?.toLowerCase();
        if (words.length > 1 && ["on", "by", "due"].includes(before)) words.pop();
        continue;
      }
    }
    break; // the last word isn't a date or priority: stop
  }

  return { title: words.join(" "), dueDate, priority };
}
