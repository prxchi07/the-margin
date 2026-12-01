import { describe, expect, it } from "vitest";
import { addDays, daysBetween, dayOfWeek, formatDayCount, formatDueLabel } from "@/lib/dates";
import { completeTask, createTask, matchesFilter } from "@/lib/tasks";

describe("dates", () => {
  it("adds days across months, years and leap years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-12-01", "2026-12-25")).toBe(24);
  });

  it("knows the weekday (0 = Monday)", () => {
    expect(dayOfWeek("2026-12-01")).toBe(1); // a Tuesday
  });

  it("writes friendly labels", () => {
    expect(formatDueLabel("2026-12-01", "2026-12-01")).toBe("Today");
    expect(formatDueLabel("2026-12-02", "2026-12-01")).toBe("Tomorrow");
    expect(formatDayCount(1)).toBe("1 day");
    expect(formatDayCount(3)).toBe("3 days");
  });
});

describe("tasks", () => {
  const base = { title: "Revise", priority: "medium" as const, subject: "", repeat: "none" as const };

  it("marks a normal task done", () => {
    const task = completeTask(createTask({ ...base, dueDate: "2026-12-01" }), "2026-12-01");
    expect(task.done).toBe(true);
  });

  it("moves an overdue weekly task to its next date in the future", () => {
    const task = createTask({ ...base, repeat: "weekly", dueDate: "2026-11-10" });
    const next = completeTask(task, "2026-12-01");
    expect(next.done).toBe(false);
    expect(next.dueDate).toBe("2026-12-08");
  });

  it("counts overdue tasks in Today", () => {
    const task = createTask({ ...base, dueDate: "2026-11-30" });
    expect(matchesFilter(task, "today", "2026-12-01")).toBe(true);
    expect(matchesFilter(task, "overdue", "2026-12-01")).toBe(true);
  });
});
