import { describe, expect, it } from "vitest";
import { createSubject, type Subject } from "@/lib/subjects";
import { cleanExtraction } from "@/lib/syllabusImport";
import { importChanges, matchSubject, mergeSyllabus, nameFromFile } from "@/lib/syllabusMatch";

const subject = (name: string, code = "", extra: Partial<Subject> = {}): Subject => ({ ...createSubject({ name, code, credits: null, faculty: "", minAttendance: null }), ...extra });
const dbms = subject("DBMS");
const os = subject("Operating Systems", "CSE206");

describe("matchSubject", () => {
  it.each([
    [{ name: "Anything", code: "cse-206" }, "Operating Systems", "code"],
    [{ name: "operating  systems", code: "" }, "Operating Systems", "name"],
    [{ name: "Database Management Systems", code: "CSE204" }, "DBMS", "initials"],
  ])("%o matches %s by %s", (found, name, why) => expect(matchSubject([dbms, os], found)).toMatchObject({ kind: "match", subject: { name }, why }));

  it("works the other way round, and ignores small words and &", () => {
    expect(matchSubject([subject("Database Management System")], { name: "D.B.M.S.", code: "" })).toMatchObject({ kind: "match", why: "initials" });
    expect(matchSubject([subject("Design and Analysis of Algorithms")], { name: "Design & Analysis Algorithms", code: "" })).toMatchObject({ kind: "match", why: "name" });
  });
  it("doesn't take any short word for an abbreviation", () => {
    for (const name of ["Maths", "Java", "DSA", "SMD"]) expect(matchSubject([subject(name)], { name: "Database Management Systems", code: "" }).kind).toBe("new");
  });
  it("asks when it can't be sure", () => {
    expect(matchSubject([subject("Operating Systems Lab")], { name: "Operating Systems", code: "" }).kind).toBe("unsure");
    expect(matchSubject([subject("CN")], { name: "Computer Networks", code: "" }).kind).toBe("unsure"); // only two letters
    expect(matchSubject([os], { name: "Operating Systems", code: "CSE299" }).kind).toBe("unsure"); // same name, different code
    expect(matchSubject([subject("DBMS"), subject("dbms")], { name: "DBMS", code: "" }).kind).toBe("unsure"); // two of them
    expect(matchSubject([os], { name: "", code: "" }).kind).toBe("unsure");
  });
  it("says new for something else, or when you have no subjects", () => {
    expect(matchSubject([dbms, os], { name: "Discrete Mathematics", code: "MAT201" }).kind).toBe("new");
    expect(matchSubject([], { name: "", code: "" }).kind).toBe("new");
  });
  it("keeps Hindi names apart", () => {
    expect(matchSubject([subject("हिन्दी साहित्य")], { name: "भारतीय इतिहास", code: "" }).kind).toBe("new");
    expect(matchSubject([subject("हिन्दी साहित्य")], { name: "हिन्दी साहित्य", code: "" })).toMatchObject({ kind: "match" });
  });
});

describe("mergeSyllabus", () => {
  const mine = { units: [{ id: "u1", title: "Unit 1: Introduction", topics: [{ id: "t1", title: "ER diagrams", done: true }, { id: "t2", title: "Data models", done: false }] }] };

  it("importing the same file again changes nothing and keeps ticks and ids", () => {
    const again = mergeSyllabus(mine, [{ title: "Module I - Introduction", topics: ["ER Diagrams", "data  models"] }]);
    expect(again.syllabus).toEqual(mine);
    expect(again).toMatchObject({ newUnits: 0, newTopics: 0, alreadyThere: 2 });
  });
  it("adds only what's missing", () => {
    const merged = mergeSyllabus(mine, [{ title: "Unit 1", topics: ["ER diagrams", "Keys"] }, { title: "Unit 2: SQL", topics: ["Joins", "joins"] }]);
    expect(merged).toMatchObject({ newUnits: 1, newTopics: 2, alreadyThere: 1 });
    expect(merged.syllabus.units[0].topics.map((t) => [t.title, t.done])).toEqual([["ER diagrams", true], ["Data models", false], ["Keys", false]]);
  });
  it("doesn't mix up different units that share a number's topics or name", () => {
    expect(mergeSyllabus(mine, [{ title: "Unit 2: Introduction", topics: ["Views"] }]).newUnits).toBe(1);
    expect(mergeSyllabus(mine, [{ title: "Unit 1: Graph theory", topics: ["Trees"] }]).newUnits).toBe(1);
  });
  it("recognises an unnumbered unit by its topics, and never changes the original", () => {
    const before = JSON.stringify(mine);
    expect(mergeSyllabus(mine, [{ title: "Basics", topics: ["ER diagrams", "Data models", "Schemas"] }]).newUnits).toBe(0);
    expect(JSON.stringify(mine)).toBe(before);
  });
});

it("fills in blanks but never overwrites what you typed", () => {
  const found = { code: "CSE204", credits: 4, units: [] };
  expect(importChanges(subject("DBMS"), found)).toMatchObject({ code: "CSE204", credits: 4 });
  const mine = importChanges(subject("DBMS", "MY1", { credits: 3 }), found);
  expect(mine).not.toHaveProperty("code");
  expect(mine).not.toHaveProperty("credits");
  expect(mine).not.toHaveProperty("name");
});

it("suggests a name from the file", () => {
  expect(nameFromFile("DBMS_Syllabus-2026 (1).pdf")).toBe("DBMS");
  expect(nameFromFile("IMG_2041.jpg")).toBe("");
});

it("keeps a nameless syllabus that has units, drops an empty one", () => {
  expect(cleanExtraction({ subjects: [{ units: [{ title: "Unit 1", topics: ["A"] }] }, { name: "", units: [] }] })).toHaveLength(1);
});
