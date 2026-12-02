import { describe, expect, it } from "vitest";
import { CODE_LENGTH, deckPayload, importDeck, importTimetable, makeShareCode, normaliseCode, timetablePayload } from "@/lib/share";
import type { Subject } from "@/lib/subjects";
import type { TimetableSlot } from "@/lib/timetable";

const subject = (id: string, name: string, code: string): Subject => ({
  id, name, code, credits: 4, faculty: "", minAttendance: null, attended: 5, totalClasses: 6, examDates: [], syllabus: { units: [] }, createdAt: "",
});
const slot = (id: string, subjectId: string): TimetableSlot => ({ id, subjectId, day: 0, start: "09:00", end: "10:00", type: "lecture", room: "E1" });

describe("share codes", () => {
  it("makes readable 8-character codes and normalises typed ones", () => {
    const code = makeShareCode();
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).not.toMatch(/[01OIL]/);
    expect(normaliseCode(" abcd-2345 ")).toBe("ABCD2345");
    expect(normaliseCode("ABCD0123")).toBeNull(); // 0 and 1 are never used
    expect(normaliseCode("short")).toBeNull();
  });
});

describe("decks", () => {
  it("copies only the deck's cards and gives the importer a fresh schedule", () => {
    const deck = { id: "d", name: "DBMS", subject: "", createdAt: "" };
    const card = (id: string, deckId: string) => ({ id, deckId, front: `Q${id}`, back: "A", createdAt: "", lastReviewedAt: "2026-11-01", ease: 1.3, intervalDays: 40, reps: 5, lapses: 2, dueDate: "2027-01-01" });
    const payload = deckPayload(deck, [card("1", "d"), card("2", "other")]);
    expect(payload.cards).toEqual([{ front: "Q1", back: "A" }]);
    const { deck: copy, cards } = importDeck(payload, "2026-12-01");
    expect(copy.id).not.toBe("d");
    expect(cards[0]).toMatchObject({ deckId: copy.id, reps: 0, ease: 2.5, dueDate: "2026-12-01", lastReviewedAt: null });
  });
});

describe("timetables", () => {
  it("shares no attendance numbers and reuses the importer's matching subjects", () => {
    const payload = timetablePayload([subject("a", "DBMS", "CSE204"), subject("b", "OS", "CSE206"), subject("c", "Unused", "")], [slot("1", "a"), slot("2", "b")]);
    expect(payload.subjects.map((s) => s.name)).toEqual(["DBMS", "OS"]);
    expect(JSON.stringify(payload)).not.toContain("attended");

    const mine = [subject("x", "Database Management", "cse204")];
    const { newSubjects, slots } = importTimetable(payload, mine);
    expect(newSubjects.map((s) => s.name)).toEqual(["OS"]); // DBMS matched by code
    expect(slots.map((s) => s.subjectId)).toEqual(["x", newSubjects[0].id]);
  });
});
