import { describe, expect, it } from "vitest";
import { daysLeft, expiryCutoff, filesIn, groupTrash, packTrash, titleOf, unpackTrash, type TrashItem } from "@/lib/trash";
import { cleanFeedback } from "@/lib/feedback";
import { USER_COLLECTIONS } from "@/lib/userData";

const item = (collection: string, id: string, data: Record<string, unknown> = {}): TrashItem => ({ collection, id, data: { id, ...data } });
const when = "2026-12-01T10:00:00.000Z";

describe("packing", () => {
  it("comes back exactly as it went in, nested tables and all", () => {
    const items = [item("pages", "p", { title: "T", blocks: [{ type: "table", rows: [{ cells: ["a", "ब"] }] }] }), item("cards", "c", { front: "Q" })];
    expect(packTrash(items, "g", when).flatMap(unpackTrash)).toEqual(items);
  });
  it("splits something huge into parts that each fit, and loses nothing", () => {
    const items = [item("subjects", "s", { name: "DBMS" }), ...Array.from({ length: 900 }, (_, i) => item("attendance", `a${i}`, { note: "x".repeat(2000) }))];
    const parts = packTrash(items, "g", when);
    expect(parts.length).toBeGreaterThan(1);
    for (const part of parts) expect(part.payload.length).toBeLessThan(900_000);
    expect(parts.flatMap(unpackTrash)).toHaveLength(items.length);
    const [group, ...rest] = groupTrash([...parts].reverse());
    expect(rest).toEqual([]);
    expect(group).toMatchObject({ title: "DBMS", kind: "subjects" });
    expect(group.parts.map((p) => p.part)).toEqual(parts.map((p) => p.part)); // in order again
  });
  it("survives damaged trash", () => {
    const [doc] = packTrash([item("tasks", "t")], "g", when);
    expect(unpackTrash({ ...doc, payload: "{oops" })).toEqual([]);
    expect(unpackTrash({ ...doc, payload: "[null, {}]" })).toEqual([]);
  });
});

it("finds a name for any kind of thing", () => {
  expect(titleOf(item("tasks", "t", { title: "Essay" }))).toBe("Essay");
  expect(titleOf(item("cards", "c", { front: "What is BCNF?" }))).toBe("What is BCNF?");
  expect(titleOf(item("pages", "p", { title: "  " }))).toBe("Untitled");
});

it("only ever removes the person's own uploaded files", () => {
  const paths = ["users/me/notes/n/a.pdf", "users/other/notes/n/b.pdf", "users/me/notes/../../other/c.pdf", 42, undefined];
  expect(filesIn([item("notes", "n", { attachments: paths.map((path) => ({ path })) })], "me")).toEqual(["users/me/notes/n/a.pdf"]);
});

it("counts down 30 days and agrees with the clean-up", () => {
  const start = Date.parse(when);
  expect(daysLeft(when, start)).toBe(30);
  expect(daysLeft(when, start + 29.5 * 86_400_000)).toBe(1);
  expect(daysLeft(when, start + 31 * 86_400_000)).toBe(0);
  expect(when < expiryCutoff(start + 29 * 86_400_000)).toBe(false);
  expect(when < expiryCutoff(start + 31 * 86_400_000)).toBe(true);
});

it("trash is part of the data download", () => expect(USER_COLLECTIONS).toContain("trash"));

it("feedback keeps only what's expected", () => {
  expect(cleanFeedback({ kind: "broken", text: "  hi ", page: "/tasks", extra: "x" })).toEqual({ kind: "broken", text: "hi", page: "/tasks", device: "", build: "" });
  for (const bad of [null, {}, { kind: "toString", text: "x" }, { kind: "idea", text: "   " }, { kind: "idea", text: 5 }]) expect(cleanFeedback(bad as never)).toBeNull();
  expect(cleanFeedback({ kind: "idea", text: "y".repeat(9999) })?.text).toHaveLength(2000);
});
