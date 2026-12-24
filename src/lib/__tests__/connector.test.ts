import { describe, expect, it } from "vitest";
import { activeCards, gradeReport, pickOne, pickSubject, pickTopic, textToBlocks } from "@/lib/connector";
import { createCard, createDeck } from "@/lib/flashcards";
import { DEFAULT_GRADE_SETTINGS } from "@/lib/grades";
import { createSubject, type Subject } from "@/lib/subjects";

const subject = (name: string, code = "", extra: Partial<Subject> = {}): Subject => ({ ...createSubject({ name, code, credits: 4, faculty: "", minAttendance: null }), ...extra });

describe("finding what the AI means", () => {
  const name = (item: string) => item;
  it("prefers an exact match, then a part of the name", () => {
    expect(pickOne(["Lab", "Lab record"], "lab", "task", name)).toEqual({ found: "Lab" });
    expect(pickOne(["DBMS quiz", "Lab record"], "record", "task", name)).toEqual({ found: "Lab record" });
  });
  it("never guesses between several, and says what exists", () => {
    expect(pickOne(["Read ch 1", "Read ch 2"], "read", "task", name)).toHaveProperty("error", expect.stringContaining("Several tasks"));
    expect(pickOne(["Same", "Same"], "same", "task", name)).toHaveProperty("error");
    expect(pickOne(["A"], "zzz", "task", name)).toHaveProperty("error", expect.stringContaining("A"));
    expect(pickOne(["A"], " ", "task", name)).toHaveProperty("error"); // empty text must not match everything
    expect(pickOne([], "x", "task", name)).toHaveProperty("error", expect.stringContaining("none yet"));
  });
  it("finds subjects by code, name or initials", () => {
    const all = [subject("Database Management Systems", "CSE204"), subject("Data Structures", "CSE202"), subject("Operating Systems", "CSE206")];
    expect(pickSubject(all, "cse202")).toEqual({ found: all[1] });
    expect(pickSubject(all, "operating")).toEqual({ found: all[2] });
    expect(pickSubject(all, "DBMS")).toEqual({ found: all[0] });
    expect(pickSubject(all, "data")).toHaveProperty("error"); // two subjects start with "Data"
  });
  it("asks for the unit when a topic is in two of them", () => {
    const units = ["Unit 1", "Unit 2"].map((title) => ({ id: title, title, topics: [{ id: `${title}-t`, title: "Introduction", done: false }] }));
    expect(pickTopic(units, "Introduction", "")).toHaveProperty("error", expect.stringContaining("unit"));
    expect(pickTopic(units, "Introduction", "Unit 2")).toMatchObject({ found: { topic: { id: "Unit 2-t" } } });
  });
});

it("cards of a past semester's decks don't count", () => {
  const now = createDeck("Now", "");
  const old = { ...createDeck("Old", ""), archivedIn: "sem-1" };
  const cards = [createCard(now.id, "q", "a", "2026-12-01"), createCard(old.id, "q", "a", "2026-12-01")];
  expect(activeCards(cards, [now, old])).toEqual({ decks: [now], cards: [cards[0]] });
});

describe("grade report", () => {
  const marks = [
    { id: "1", name: "Internal", maxMarks: 30, weight: 30, scored: 24 },
    { id: "2", name: "End-term", maxMarks: 70, weight: 70, scored: null },
  ];
  it("says what's needed for each grade, rounded up", () => {
    const [report] = gradeReport([subject("DBMS", "", { assessments: marks })], DEFAULT_GRADE_SETTINGS).subjects;
    expect(report.percentSoFar).toBe(80);
    // 90 overall needs 66 of the 70 left = 94.2857…%, so 94.3
    expect(report.neededOnTheRest.find((n) => n.grade === "O")?.needs).toBe("94.3% of the remaining marks");
    expect(report.neededOnTheRest.some((n) => n.grade === "F")).toBe(false);
  });
  it("copes with no marks and with a target out of reach", () => {
    const empty = gradeReport([subject("New")], DEFAULT_GRADE_SETTINGS);
    expect(empty).toMatchObject({ projectedSgpa: "—", leftOutOfSgpa: ["New"], sgpaNeededForTarget: null });
    const past = [{ id: "s1", label: "S1", sgpa: 6, credits: 20 }];
    expect(gradeReport([subject("New")], { ...DEFAULT_GRADE_SETTINGS, pastSemesters: past, targetCgpa: 9.5 }).sgpaNeededForTarget).toBe("not reachable this semester");
  });
});

describe("text to page blocks", () => {
  it("understands headings, lists, checklists, callouts and plain text", () => {
    const blocks = textToBlocks("## Joins\n\nPlain line\n- item\n- [ ] todo\n- [x] finished\n> note\n#hashtag");
    expect(blocks.map((b) => [b.type, b.text, b.done])).toEqual([
      ["heading", "Joins", undefined], ["text", "Plain line", undefined], ["list", "item", undefined],
      ["check", "todo", false], ["check", "finished", true], ["callout", "note", undefined], ["text", "#hashtag", undefined],
    ]);
  });
  it("makes one table with equal rows, without the divider line", () => {
    const [table, after] = textToBlocks("| Key | Use |\n|---|---|\n| PK |\nafter");
    expect(table.rows).toEqual([{ cells: ["Key", "Use"] }, { cells: ["PK", ""] }]);
    expect(after.text).toBe("after");
  });
  it("keeps one empty block for an empty page, and never saves undefined (Firestore refuses it)", () => {
    expect(textToBlocks("  \n ")).toHaveLength(1);
    for (const block of textToBlocks("# a\n- [ ] b\n| c |")) expect(Object.values(block)).not.toContain(undefined);
  });
});
