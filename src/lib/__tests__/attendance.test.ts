import { describe, expect, it } from "vitest";
import { attendanceAdvice, formatPercent, summarize } from "@/lib/attendance";

/*
  The bunk calculator is checked against the DEFINITION, by brute force:
    can skip   = the most classes k you can miss with attended/(total + k) still ≥ rule
    must attend = the fewest classes n to attend so (attended + n)/(total + n) ≥ rule
  We count k and n one by one (slow but obviously right) and compare with the
  fast formulas in attendance.ts, for many rules and every attended/total up to 60.
*/

const RULES = [50, 60, 65, 70, 75, 80, 85, 90, 100];

/** Is attended/total at least rule% ? Uses whole numbers only, so no rounding errors. */
function meets(attended: number, total: number, rule: number): boolean {
  return attended * 100 >= rule * total;
}

describe("summarize (bunk calculator)", () => {
  it("matches a brute-force count for every case up to 60 classes", () => {
    for (const rule of RULES) {
      for (let total = 1; total <= 60; total++) {
        for (let attended = 0; attended <= total; attended++) {
          const summary = summarize(attended, total, rule);

          let canSkip = 0;
          while (meets(attended, total + canSkip + 1, rule)) canSkip++;
          if (!meets(attended, total, rule)) canSkip = 0;
          expect(summary.canSkip, `rule ${rule}, ${attended}/${total}`).toBe(canSkip);

          if (meets(attended, total, rule)) {
            expect(summary.mustAttend).toBe(0);
          } else if (rule === 100) {
            expect(summary.mustAttend).toBeNull(); // one absence can never be made up
          } else {
            let mustAttend = 0;
            while (!meets(attended + mustAttend, total + mustAttend, rule)) mustAttend++;
            expect(summary.mustAttend, `rule ${rule}, ${attended}/${total}`).toBe(mustAttend);
          }
        }
      }
    }
  });

  it("works through the examples from PLAN.md", () => {
    expect(summarize(22, 25, 75).canSkip).toBe(4);
    expect(summarize(18, 25, 75).mustAttend).toBe(3);
  });

  it("gives the right level and advice", () => {
    expect(summarize(0, 0, 75).level).toBe("none");
    expect(summarize(8, 10, 75).level).toBe("edge");
    expect(attendanceAdvice(summarize(8, 10, 75))).toContain("On the edge");
    expect(attendanceAdvice(summarize(18, 25, 75))).toBe("Attend the next 3 classes to get back to 75%.");
  });
});

describe("formatPercent", () => {
  it("rounds down so 74.9% never shows as 75%", () => {
    expect(formatPercent((749 / 1000) * 100)).toBe("74%");
    expect(formatPercent(80)).toBe("80%");
    expect(formatPercent(null)).toBe("–");
  });
});
