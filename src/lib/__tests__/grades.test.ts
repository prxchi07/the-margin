import { describe, expect, it } from "vitest";
import type { Assessment } from "@/lib/grades";
import { DEFAULT_GRADE_SCALE, cgpa, earned, formatGpa, gradeFor, percentSoFar, projectedPercent, requirementFor, sgpaNeededFor, weightedGpa } from "@/lib/grades";

const a = (name: string, maxMarks: number, weight: number, scored: number | null): Assessment => ({ id: name, name, maxMarks, weight, scored });

// Amity-style: 30 internal + 70 end-term
const internalsDone = [a("Attendance", 5, 5, 5), a("CT", 15, 15, 12), a("Assignment", 5, 5, 4), a("Viva", 5, 5, 4), a("End-term", 70, 70, null)];

describe("grades maths", () => {
  it("adds up earned marks out of 100", () => {
    expect(earned(internalsDone)).toBe(25); // 5 + 12 + 4 + 4
    expect(percentSoFar(internalsDone)).toBeCloseTo(83.33, 2); // 25 of 30
  });

  it("projects the final % at the same rate", () => {
    expect(projectedPercent(internalsDone)).toBeCloseTo(83.33, 2);
    expect(projectedPercent(internalsDone, 50)).toBe(60); // 25 + 35
  });

  it("works out what the end-term needs for a grade", () => {
    const forO = requirementFor(internalsDone, 90); // need 65 of 70 → 92.86%
    expect(forO.status).toBe("possible");
    if (forO.status === "possible") expect(forO.percentOnRest).toBeCloseTo(92.857, 2);
    expect(requirementFor(internalsDone, 20).status).toBe("secured");
    const lowInternals = [a("Internal", 30, 30, 3), a("End-term", 70, 70, null)];
    expect(requirementFor(lowInternals, 90).status).toBe("impossible"); // 3 + 70 < 90
  });

  it("picks the right band at the edges", () => {
    expect(gradeFor(90, DEFAULT_GRADE_SCALE).grade).toBe("O");
    expect(gradeFor(89.99, DEFAULT_GRADE_SCALE).grade).toBe("A+");
    expect(gradeFor(12, DEFAULT_GRADE_SCALE).grade).toBe("F");
  });

  it("computes SGPA and CGPA weighted by credits", () => {
    expect(weightedGpa([{ points: 10, credits: 4 }, { points: 7, credits: 2 }])).toBe(9);
    expect(cgpa([{ id: "1", label: "Sem 1", sgpa: 8, credits: 20 }], { sgpa: 9, credits: 20 })).toBe(8.5);
    expect(sgpaNeededFor(9, [{ id: "1", label: "Sem 1", sgpa: 8.5, credits: 20 }], 20)).toBeCloseTo(9.5, 5);
    expect(formatGpa(8.666)).toBe("8.67");
    expect(weightedGpa([])).toBeNull();
  });
});
