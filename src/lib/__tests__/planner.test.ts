import { describe, expect, it } from "vitest";
import { buildPlan, monthGrid, planFor } from "@/lib/planner";
import type { Subject } from "@/lib/subjects";

function subject(id: string, examDate: string | null, topicCount: number, done = 0): Subject {
  return {
    id, name: id.toUpperCase(), code: "", credits: 4, faculty: "", minAttendance: null, attended: 0, totalClasses: 0, createdAt: "",
    examDates: examDate ? [{ id: "e", label: "End-term", date: examDate }] : [],
    syllabus: { units: [{ id: "u", title: "Unit 1", topics: Array.from({ length: topicCount }, (_, i) => ({ id: `${id}${i}`, title: `T${i}`, done: i < done })) }] },
  };
}

const TODAY = "2026-12-01";

describe("buildPlan", () => {
  it("schedules every open topic before the exam and keeps the day before for revision", () => {
    const plan = buildPlan([subject("dbms", "2026-12-07", 10, 2)], TODAY);
    const scheduled = plan.days.flatMap((day) => day.topics);
    expect(scheduled).toHaveLength(8); // 10 topics, 2 already done
    expect(plan.unscheduled).toHaveLength(0);
    expect(planFor(plan, "2026-12-06")?.revise[0].subjectName).toBe("DBMS");
    expect(scheduled.every((topic) => topic.topicId !== "dbms0")).toBe(true); // done topics skipped
  });

  it("never puts more than the daily limit on a day", () => {
    const plan = buildPlan([subject("a", "2026-12-04", 30), subject("b", "2026-12-05", 30)], TODAY, 4);
    expect(Math.max(...plan.days.map((day) => day.topics.length))).toBeLessThanOrEqual(4);
    expect(plan.unscheduled.length).toBeGreaterThan(0); // too much to fit → reported, not dropped
  });

  it("gives the sooner, more crowded exam priority", () => {
    const plan = buildPlan([subject("soon", "2026-12-04", 6), subject("later", "2026-12-20", 6)], TODAY, 2);
    expect(plan.days[0].topics.every((topic) => topic.subjectId === "soon")).toBe(true);
  });

  it("ignores subjects without upcoming exams", () => {
    expect(buildPlan([subject("x", null, 5), subject("y", "2026-11-20", 5)], TODAY).examCount).toBe(0);
  });
});

describe("monthGrid", () => {
  it("starts weeks on Monday", () => {
    const weeks = monthGrid(2026, 12); // 1 Dec 2026 is a Tuesday
    expect(weeks[0][0]).toBeNull();
    expect(weeks[0][1]).toBe("2026-12-01");
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });
});
