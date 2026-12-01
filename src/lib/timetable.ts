import { dayOfWeek } from "@/lib/dates";

/*
  Weekly timetable: each slot is "this subject, on this weekday, at this time".
  Days are numbered Monday = 0 … Sunday = 6 (how Indian timetables are written).
*/

export type SlotType = "lecture" | "lab" | "tutorial";

export type TimetableSlot = {
  id: string;
  subjectId: string;
  day: number; // 0 = Monday … 6 = Sunday
  start: string; // "09:00" (24-hour, so it sorts correctly as text)
  end: string; // "10:00"
  type: SlotType;
  room: string;
};

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const SLOT_TYPE_LABELS: Record<SlotType, string> = { lecture: "Lecture", lab: "Lab", tutorial: "Tutorial" };

export function createSlot(input: Omit<TimetableSlot, "id">): TimetableSlot {
  // Omit<> = every field of TimetableSlot except "id" (we generate that here)
  return { ...input, id: crypto.randomUUID(), room: input.room.trim() };
}

/** The slots on a given weekday, earliest first. */
export function slotsOnDay(slots: TimetableSlot[], day: number): TimetableSlot[] {
  return slots.filter((slot) => slot.day === day).sort((a, b) => (a.start < b.start ? -1 : 1));
}

/** The slots happening on a specific date. */
export function slotsOnDate(slots: TimetableSlot[], dateKey: string): TimetableSlot[] {
  return slotsOnDay(slots, dayOfWeek(dateKey));
}

/**
 * Attendance records for timetable classes get a predictable id: date + slot.
 * Marking the same class twice then REPLACES the first mark instead of
 * counting the class twice.
 */
export function slotRecordId(dateKey: string, slotId: string): string {
  return `${dateKey}_${slotId}`;
}

/** "14:30" → "2:30 pm" */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "pm" : "am";
  const twelveHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${twelveHour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}
