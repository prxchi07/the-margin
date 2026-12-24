import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { changeMood, moodPatterns, needsKindness, type MoodEntry } from "@/lib/mood";
import { addDays } from "@/lib/dates";

const day = (n: number) => addDays("2026-12-01", -n);
const mood = (n: number, level: MoodEntry["level"], extra: Partial<MoodEntry> = {}) => changeMood(null, day(n), { level, ...extra }, "now");

it("keeps one entry per day and only changes what you touched", () => {
  const first = mood(0, 4, { note: "hi" });
  expect(changeMood(first, day(0), { level: 2 }, "later")).toMatchObject({ id: day(0), level: 2, note: "hi" });
});

describe("patterns", () => {
  const good = [0, 1, 2, 3, 4].map((n) => mood(n, 5));
  const low = [5, 6, 7, 8, 9].map((n) => mood(n, 2));
  const focus = new Map(good.map((m) => [m.date, 45]));
  it("needs enough days on both sides", () => {
    expect(moodPatterns([...good, ...low.slice(0, 4)], focus)).toEqual([]);
    expect(moodPatterns([...good, ...low], focus)[0]).toMatch(/focus went together with a better mood/);
  });
  it("stays quiet when there's no clear difference", () => {
    expect(moodPatterns([...good, ...low].map((m) => ({ ...m, level: 3 as const })), focus)).toEqual([]);
  });
});

it("shows the kind note only for several rough days close together", () => {
  expect(needsKindness([0, 1, 2].map((n) => mood(n, 1)), day(0))).toBe(true);
  expect(needsKindness([0, 1].map((n) => mood(n, 1)), day(0))).toBe(false);
  expect(needsKindness([10, 11, 12].map((n) => mood(n, 1)), day(0))).toBe(false);
});

it("mood never reaches the AI: no AI or MCP code mentions it", () => {
  for (const file of ["src/lib/studyContext.ts", "src/lib/server/studyActions.ts", "src/lib/server/mcp/tools.ts", "src/lib/connector.ts", "src/components/assistant/AssistantView.tsx"]) {
    expect(readFileSync(file, "utf8")).not.toMatch(/mood/i);
  }
});
