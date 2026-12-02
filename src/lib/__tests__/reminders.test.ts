import { describe, expect, it } from "vitest";
import { classesToMark, minutesOf } from "@/lib/reminders";
import type { TimetableSlot } from "@/lib/timetable";
import type { AttendanceRecord } from "@/lib/attendance";

const DATE = "2026-12-01"; // a Tuesday (day 1)
const slot = (id: string, start: string, end: string, subjectId = "dbms", day = 1): TimetableSlot => ({ id, subjectId, day, start, end, type: "lecture", room: "" });

describe("classesToMark", () => {
  const slots = [slot("a", "09:00", "10:00"), slot("b", "11:00", "12:00"), slot("c", "09:00", "10:00", "dbms", 2), slot("d", "08:00", "09:00", "gone")];

  it("lists only today's ended, unmarked classes of existing subjects", () => {
    expect(classesToMark(slots, [], ["dbms"], DATE, minutesOf("10:30")).map((s) => s.id)).toEqual(["a"]);
    expect(classesToMark(slots, [], ["dbms"], DATE, minutesOf("12:00")).map((s) => s.id)).toEqual(["a", "b"]);
  });

  it("drops classes already marked and everything on a holiday", () => {
    const record: AttendanceRecord = { id: `${DATE}_a`, subjectId: "dbms", date: DATE, status: "present", slotId: "a", createdAt: "" };
    expect(classesToMark(slots, [record], ["dbms"], DATE, minutesOf("12:00")).map((s) => s.id)).toEqual(["b"]);
    expect(classesToMark(slots, [], ["dbms"], DATE, minutesOf("12:00"), [DATE])).toEqual([]);
  });
});
