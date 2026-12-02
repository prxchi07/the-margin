import { describe, expect, it } from "vitest";
import { weekStart, weeklyReport } from "@/lib/weekly";

const session = (dateKey: string, minutes: number) => ({ id: dateKey + minutes, dateKey, endedAt: "", minutes, taskId: null, taskTitle: "", subject: "" });

describe("weekly report", () => {
  it("finds Monday of the week", () => {
    expect(weekStart("2026-12-01")).toBe("2026-11-30"); // Tuesday → Monday
    expect(weekStart("2026-12-06")).toBe("2026-11-30"); // Sunday → the same Monday
  });

  it("adds up the week and writes a headline from the best day", () => {
    const report = weeklyReport("2026-11-30", {
      sessions: [session("2026-11-30", 60), session("2026-12-01", 150), session("2026-12-01", 30), session("2026-12-08", 999)],
      tasks: [
        { id: "t", title: "x", done: true, priority: "low", dueDate: null, subject: "", repeat: "none", subtasks: [], createdAt: "", completedAt: "2026-12-02T10:00:00Z" },
        { id: "u", title: "y", done: true, priority: "low", dueDate: null, subject: "", repeat: "none", subtasks: [], createdAt: "", completedAt: "2026-11-20T10:00:00Z" },
      ],
      reviewDays: [{ id: "2026-12-01", reviews: 10, remembered: 8 }],
      records: [
        { id: "a", subjectId: "s", date: "2026-12-01", status: "present", slotId: null, createdAt: "" },
        { id: "b", subjectId: "s", date: "2026-12-02", status: "absent", slotId: null, createdAt: "" },
        { id: "c", subjectId: "s", date: "2026-12-03", status: "cancelled", slotId: null, createdAt: "" },
      ],
      practice: [],
    });
    expect(report.focusMinutes).toBe(240);
    expect(report.bestDay).toEqual({ day: "2026-12-01", minutes: 180 });
    expect(report.tasksDone).toBe(1);
    expect(report.classesHeld).toBe(2);
    expect(report.classesAttended).toBe(1);
    expect(report.headline).toBe("A 4-hour week, best on Tuesday");
  });

  it("has a calm headline for an empty week", () => {
    expect(weeklyReport("2026-11-30", { sessions: [], tasks: [], reviewDays: [], records: [], practice: [] }).headline).toBe("A quiet week on the desk");
  });
});
