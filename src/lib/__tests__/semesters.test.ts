import { describe, expect, it } from "vitest";
import { createSubject, type Subject } from "@/lib/subjects";
import { FIRST_SEMESTER, looksFinished, nameOf, nextName, semesterOf, semesterResult, withPastSemester } from "@/lib/semesters";

const subject = (extra: Partial<Subject>): Subject => ({ ...createSubject({ name: "S", code: "", credits: 4, faculty: "", minAttendance: null }), ...extra });

it("subjects from before semesters existed belong to the first one", () => {
  expect(semesterOf(subject({}))).toBe(FIRST_SEMESTER);
  expect(semesterOf(subject({ semesterId: "sem-x" }))).toBe("sem-x");
  expect(nameOf({ current: FIRST_SEMESTER, list: [] }, FIRST_SEMESTER)).toBe("First semester");
});

it("suggests the next name", () => {
  expect(nextName("Semester 3")).toBe("Semester 4");
  expect(nextName("Sem 9 (final)")).toBe("Sem 10 (final)");
  expect(nextName("Odd sem")).toBe("");
});

describe("SGPA for the CGPA", () => {
  const marks = (percent: number) => [{ id: "a", name: "All", maxMarks: 100, weight: 100, scored: percent }];
  it("uses projected marks and lists what it left out", () => {
    const result = semesterResult([subject({ name: "A", assessments: marks(95) }), subject({ name: "B", credits: null, assessments: marks(80) }), subject({ name: "C" })]);
    expect(result.credits).toBe(4);
    expect(result.sgpa).toBe(10);
    expect(result.missing).toEqual(["B", "C"]);
  });
  it("ending the same semester twice never counts it twice", () => {
    const once = withPastSemester([{ id: "old", label: "S1", sgpa: 8, credits: 20 }], { id: "sem-1", label: "S2", sgpa: 9, credits: 22 });
    expect(withPastSemester(once, { id: "sem-1", label: "S2", sgpa: 9.5, credits: 22 })).toEqual([once[0], { id: "sem-1", label: "S2", sgpa: 9.5, credits: 22 }]);
  });
});

it("only suggests a new semester once every exam is over", () => {
  const exam = (date: string) => [{ id: date, label: "End-term", date }];
  expect(looksFinished([subject({ examDates: exam("2026-12-01") }), subject({ examDates: [] })], "2026-12-04")).toBe(true);
  expect(looksFinished([subject({ examDates: [...exam("2026-12-01"), ...exam("2026-12-10")] })], "2026-12-04")).toBe(false);
  expect(looksFinished([subject({ examDates: exam("2026-12-04") })], "2026-12-04")).toBe(false); // exam day itself
  expect(looksFinished([subject({})], "2026-12-04")).toBe(false); // no exams known: no guessing
});
