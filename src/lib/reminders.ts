import type { AttendanceRecord } from "@/lib/attendance";
import type { TimetableSlot } from "@/lib/timetable";
import { slotRecordId, slotsOnDate } from "@/lib/timetable";

/*
  Class reminders: which of today's timetable classes have ENDED and still
  have no attendance mark. Used by the front page ("mark today's classes")
  and by the optional notifications.
*/

/** "09:30" → 570 (minutes since midnight). */
export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function classesToMark(
  slots: TimetableSlot[],
  records: AttendanceRecord[],
  subjectIds: string[],
  date: string,
  nowMinutes: number,
  holidayDates: string[] = [],
): TimetableSlot[] {
  if (holidayDates.includes(date)) return []; // no classes on holidays
  const marked = new Set(records.map((record) => record.id));
  return slotsOnDate(slots, date).filter(
    (slot) => subjectIds.includes(slot.subjectId) && minutesOf(slot.end) <= nowMinutes && !marked.has(slotRecordId(date, slot.id)),
  );
}
