import { describe, expect, it } from "vitest";
import { chunkDocs, retrieve, tokenize } from "@/lib/retrieval";
import { neighbourStatus, practiceAccuracy, practiceStreak, safeLink } from "@/lib/blocks";
import type { PracticeLog } from "@/lib/blocks";
import { bestStreak, focusBySubject } from "@/lib/stats";

describe("retrieval (BM25)", () => {
  const docs = [
    { id: "1", title: "DBMS · Unit 1", text: "Functional dependencies\nBCNF and 3NF normalization" },
    { id: "2", title: "DBMS · Unit 2", text: "Transactions, ACID properties, concurrency control" },
    { id: "3", title: "Note: recipe", text: "Boil pasta for ten minutes" },
  ];

  it("tokenizes without stop words and plurals", () => {
    expect(tokenize("What are the ACID properties?")).toEqual(["acid", "propertie"]);
  });

  it("ranks the matching unit first and ignores unrelated notes", () => {
    const results = retrieve("explain ACID transactions", docs);
    expect(results[0].docId).toBe("2");
    expect(results.some((chunk) => chunk.docId === "3")).toBe(false);
  });

  it("returns nothing for a question made only of stop words", () => {
    expect(retrieve("what is the", docs)).toEqual([]);
  });

  it("splits long documents into chunks", () => {
    const long = { id: "x", title: "Long", text: "word ".repeat(1000) };
    expect(chunkDocs([long]).length).toBeGreaterThan(1);
  });
});

describe("building blocks", () => {
  it("only keeps http(s) links", () => {
    expect(safeLink("github.com/me/repo")).toBe("https://github.com/me/repo");
    expect(safeLink("javascript:alert(1)")).toBe("");
    expect(safeLink("")).toBe("");
  });

  it("moves board cards between neighbouring columns", () => {
    expect(neighbourStatus("todo", 1)).toBe("doing");
    expect(neighbourStatus("todo", -1)).toBeNull();
    expect(neighbourStatus("done", 1)).toBeNull();
  });

  it("works out practice streak and accuracy", () => {
    const log = (date: string, count: number, correct: number | null): PracticeLog => ({
      id: date + count, kind: "MCQs", date, count, correct, subjectId: null, note: "", createdAt: "",
    });
    const logs = [log("2026-12-01", 10, 8), log("2026-11-30", 5, null), log("2026-11-28", 10, 6)];
    expect(practiceStreak(logs, "2026-12-01")).toBe(2);
    expect(practiceAccuracy(logs)).toBeCloseTo(0.7); // (8 + 6) / 20; the log without "correct" is ignored
  });
});

describe("stats", () => {
  it("finds the best streak ever", () => {
    expect(bestStreak(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-10", "2026-11-11"])).toBe(3);
    expect(bestStreak([])).toBe(0);
  });

  it("totals focus time by subject in a date range", () => {
    const session = (dateKey: string, minutes: number, subject: string) => ({
      id: dateKey + subject, dateKey, endedAt: "", minutes, taskId: null, taskTitle: "", subject,
    });
    const rows = focusBySubject(
      [session("2026-12-01", 50, "DBMS"), session("2026-11-30", 25, "OS"), session("2026-11-01", 99, "DBMS"), session("2026-12-01", 10, "")],
      "2026-11-25",
      "2026-12-01",
    );
    expect(rows).toEqual([
      { subject: "DBMS", minutes: 50 },
      { subject: "OS", minutes: 25 },
      { subject: "No subject", minutes: 10 },
    ]);
  });
});
