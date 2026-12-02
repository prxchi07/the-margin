import { describe, expect, it } from "vitest";
import { issueNumber, leadStory, spellNumber } from "@/lib/frontPage";
import type { Subject } from "@/lib/subjects";
import { summarize } from "@/lib/attendance";

const TODAY = "2026-12-01";

function subject(overrides: Partial<Subject>): Subject {
  return {
    id: "dbms", name: "DBMS", code: "", credits: 4, faculty: "", minAttendance: null,
    attended: 9, totalClasses: 10, examDates: [], createdAt: "",
    syllabus: { units: [] },
    ...overrides,
  };
}

const openSyllabus = {
  units: [
    { id: "u1", title: "Unit 1", topics: [{ id: "a", title: "ER", done: true }] },
    { id: "u2", title: "Unit 2", topics: [{ id: "b", title: "ACID", done: false }, { id: "c", title: "Locks", done: false }] },
    { id: "u3", title: "Unit 3", topics: [{ id: "d", title: "B+ trees", done: false }] },
  ],
};

const base = { today: TODAY, subjects: [], attendance: [], overdueTasks: 0, hasTasks: true, cardsDue: 0, focusStreak: 0 };

describe("leadStory", () => {
  it("leads with a close exam that has open topics", () => {
    const dbms = subject({ examDates: [{ id: "e", label: "End-term", date: "2026-12-07" }], syllabus: openSyllabus });
    const story = leadStory({ ...base, subjects: [dbms] });
    expect(story.headline).toBe("DBMS end-term in six days,");
    expect(story.emphasis).toBe("two units still open");
    expect(story.summary).toContain("three topics");
    expect(story.href).toBe("/subjects/dbms");
  });

  it("ignores far-away exams and finished syllabi", () => {
    const far = subject({ examDates: [{ id: "e", label: "Exam", date: "2027-02-01" }], syllabus: openSyllabus });
    expect(leadStory({ ...base, subjects: [far] }).kicker).toBe("All clear");
  });

  it("puts low attendance before overdue tasks", () => {
    const os = subject({ id: "os", name: "OS", attended: 6, totalClasses: 10 });
    const story = leadStory({ ...base, attendance: [{ subject: os, summary: summarize(6, 10, 75) }], overdueTasks: 3 });
    expect(story.kicker).toBe("Attendance alert");
    expect(story.emphasis).toBe("six classes to recover");
  });

  it("only claims what the data shows", () => {
    const empty = leadStory({ ...base, hasTasks: false });
    expect(empty.kicker).toBe("Getting started");
    expect(empty.summary).not.toMatch(/safe|overdue|minimum/);
    // tasks but no classes marked: nothing about attendance
    expect(leadStory(base).summary).toBe("Nothing is overdue.");
  });

  it("still reports a close exam when no topics are open", () => {
    const exam = [{ id: "e", label: "Viva", date: "2026-12-02" }];
    const done = { units: [openSyllabus.units[0]] };
    expect(leadStory({ ...base, subjects: [subject({ examDates: exam })] }).emphasis).toBe("no syllabus added yet");
    expect(leadStory({ ...base, subjects: [subject({ examDates: exam, syllabus: done })] }).emphasis).toBe("syllabus covered");
  });

  it("falls back to an all-clear story with the streak", () => {
    expect(leadStory({ ...base, focusStreak: 5 }).headline).toBe("Five days in a row,");
  });
});

describe("helpers", () => {
  it("spells small numbers like a newspaper", () => {
    expect(spellNumber(6)).toBe("six");
    expect(spellNumber(14)).toBe("14");
  });

  it("numbers the issue by day of the year", () => {
    expect(issueNumber("2026-01-01")).toBe(1);
    expect(issueNumber("2026-12-01")).toBe(335);
  });
});
