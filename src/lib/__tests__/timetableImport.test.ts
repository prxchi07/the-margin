import { describe, expect, it } from "vitest";
import { cleanTimetable, parseDay, parseTime } from "@/lib/timetableImport";

describe("timetable import cleaning", () => {
  it("reads days and times in common formats", () => {
    expect(parseDay("Tuesday")).toBe(1);
    expect(parseDay("THURS")).toBe(3);
    expect(parseDay("someday")).toBeNull();
    expect(parseTime("9:00")).toBe("09:00");
    expect(parseTime("2:30 PM")).toBe("14:30");
    expect(parseTime("12 am")).toBe("00:00");
    expect(parseTime("9.15")).toBe("09:15");
    expect(parseTime("25:00")).toBeNull();
  });

  it("keeps good slots and drops broken ones", () => {
    const slots = cleanTimetable({
      slots: [
        { day: "Mon", start: "9", end: "10", subject: "DBMS", code: "CSE204", type: "Lecture", room: "E-301" },
        { day: "Wed", start: "2 pm", end: "4 pm", subject: "OS Lab", type: "Practical" },
        { day: "Fun", start: "9", end: "10", subject: "X" }, // bad day
        { day: "Tue", start: "11", end: "10", subject: "Y" }, // ends before it starts
        { day: "Tue", start: "11", end: "12", subject: "" }, // no subject
        null,
      ],
    });
    expect(slots).toEqual([
      { day: 0, start: "09:00", end: "10:00", subject: "DBMS", code: "CSE204", type: "lecture", room: "E-301" },
      { day: 2, start: "14:00", end: "16:00", subject: "OS Lab", code: "", type: "lab", room: "" },
    ]);
    expect(cleanTimetable("nonsense")).toEqual([]);
  });
});
