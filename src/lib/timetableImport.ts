import type { SlotType } from "@/lib/timetable";

/*
  Timetable import: cleaning the AI's answer (shared by server and browser).
  Never trust AI output: days, times and types are checked and converted
  into the app's own format; anything unusable is dropped.
*/

export type ExtractedSlot = {
  day: number; // 0 = Monday … 6 = Sunday
  start: string; // "HH:MM", 24-hour
  end: string;
  subject: string;
  code: string;
  type: SlotType;
  room: string;
};

const DAY_PREFIXES = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const MAX_SLOTS = 80;

/** "Monday", "tue", "THURS" → 0…6, or null. */
export function parseDay(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const index = DAY_PREFIXES.indexOf(value.trim().toLowerCase().slice(0, 3));
  return index === -1 ? null : index;
}

/** "9:00", "09:00", "9 AM", "2:30 pm", "14:30" → "HH:MM" (24-hour), or null. */
export function parseTime(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{1,2})(?::|\.)?(\d{2})?\s*(am|pm)?$/i.exec(value.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? "0");
  const half = match[3]?.toLowerCase();
  if (half === "pm" && hours < 12) hours += 12;
  if (half === "am" && hours === 12) hours = 0;
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function text(value: unknown, max = 100): string {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : typeof value === "number" ? String(value) : "";
}

export function cleanTimetable(raw: unknown): ExtractedSlot[] {
  const list = raw !== null && typeof raw === "object" && Array.isArray((raw as { slots?: unknown }).slots) ? (raw as { slots: unknown[] }).slots : [];
  const slots: ExtractedSlot[] = [];
  for (const item of list.slice(0, MAX_SLOTS)) {
    if (item === null || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const day = parseDay(record.day);
    const start = parseTime(record.start);
    const end = parseTime(record.end);
    const subject = text(record.subject);
    if (day === null || start === null || end === null || end <= start || subject === "") continue;
    const typeText = text(record.type).toLowerCase();
    const type: SlotType = typeText.includes("lab") || typeText.includes("practical") ? "lab" : typeText.includes("tut") ? "tutorial" : "lecture";
    slots.push({ day, start, end, subject, code: text(record.code, 20), type, room: text(record.room, 30) });
  }
  return slots;
}
