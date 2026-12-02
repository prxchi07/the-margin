import { describe, expect, it } from "vitest";
import { startersFor } from "@/config/pageStarters";
import { backspaceAtStart, childPages, createPage, insertAfter, moveBlock, newBlock, pagePath, pageText, possibleParents, putBack, removeBlock, resizeTable, splitBlock, subjectPages, typedShortcut } from "@/lib/pages";
import { joinSpoken } from "@/lib/speech";
import { buildStudyDocs, sourceHref } from "@/lib/studyContext";

const text = (id: string, value: string, type: "text" | "list" | "heading" = "text") => newBlock(type, { id, text: value });
const page = (id: string, parentId: string | null = null, subjectId: string | null = null) => ({ ...createPage({ title: id, subjectId, parentId }), id });

describe("blocks", () => {
  it("Enter splits text, continues a list, and an empty list item ends it", () => {
    const split = splitBlock([text("a", "helloworld")], "a", 5);
    expect(split.blocks.map((b) => b.text)).toEqual(["hello", "world"]);
    expect(split.focusId).toBe(split.blocks[1].id);
    expect(splitBlock([text("a", "milk", "list")], "a", 4).blocks[1].type).toBe("list");
    expect(splitBlock([text("a", "", "list")], "a", 0).blocks).toMatchObject([{ type: "text" }]);
    expect(splitBlock([text("a", "Title", "heading")], "a", 5).blocks[1].type).toBe("text");
  });

  it("Backspace at the start first becomes text, then joins the line above", () => {
    expect(backspaceAtStart([text("a", "x", "list")], "a")?.blocks[0].type).toBe("text");
    expect(backspaceAtStart([text("a", "one"), text("b", "two")], "b")).toMatchObject({ blocks: [{ text: "onetwo" }], focusId: "a", cursor: 3 });
    expect(backspaceAtStart([text("a", "x")], "a")).toBeNull();
    expect(backspaceAtStart([newBlock("table"), text("b", "x")], "b")).toBeNull(); // never eats a table
  });

  it("delete + undo puts a block back where it was", () => {
    const blocks = [text("a", "1"), text("b", "2"), text("c", "3")];
    expect(putBack(removeBlock(blocks, "b"), blocks[1], "a")).toEqual(blocks);
    expect(putBack(removeBlock(blocks, "a"), blocks[0], null)).toEqual(blocks);
    expect(removeBlock([text("a", "1")], "a")).toHaveLength(1); // always somewhere to type
  });

  it("moves and inserts", () => {
    const blocks = [text("a", "1"), text("b", "2")];
    expect(moveBlock(blocks, "b", -1).map((b) => b.id)).toEqual(["b", "a"]);
    expect(moveBlock(blocks, "a", -1)).toBe(blocks);
    expect(insertAfter(blocks, "a", text("x", "")).map((b) => b.id)).toEqual(["a", "x", "b"]);
  });

  it("typing shortcuts", () => {
    expect(typedShortcut("- milk")).toEqual({ type: "list", text: "milk" });
    expect(typedShortcut("[] buy")?.type).toBe("check");
    expect(typedShortcut("-5 degrees")).toBeNull();
  });

  it("table resize keeps the text that still fits", () => {
    const rows = [{ cells: ["a", "b"] }, { cells: ["c", "d"] }];
    expect(resizeTable(rows, 1, 3)).toEqual([{ cells: ["a", "b", ""] }]);
    expect(resizeTable(rows, 0, 0)).toEqual([{ cells: ["a"] }]);
  });
});

describe("page tree", () => {
  const pages = [page("top"), page("child", "top"), page("grand", "child"), page("orphan", "gone")];
  it("finds children, paths, and never loses orphans", () => {
    expect(childPages(pages, null).map((p) => p.id)).toEqual(["orphan", "top"]);
    expect(pagePath(pages, "grand").map((p) => p.id)).toEqual(["top", "child", "grand"]);
  });
  it("can't be moved inside itself or its own sub-pages, and survives a loop", () => {
    expect(possibleParents(pages, "top").map((p) => p.id)).toEqual(["orphan"]);
    expect(pagePath([page("a", "b"), page("b", "a")], "a")).toHaveLength(2);
  });
  it("shows a subject's page even if its parent is in another subject", () => {
    const mixed = [page("p", null, "s1"), page("q", "p", "s2"), page("r", "p", "s1")];
    expect(subjectPages(mixed, "s1").map((p) => p.id)).toEqual(["p"]);
    expect(subjectPages(mixed, "s2").map((p) => p.id)).toEqual(["q"]);
  });
});

it("starters come from the field's templates, with fresh blocks each time", () => {
  const [first] = startersFor(["Case brief (IRAC)"]);
  expect(first.blocks()[0]).toMatchObject({ type: "heading" });
  expect(first.blocks()[0].id).not.toBe(first.blocks()[0].id);
});

it("new pages never contain undefined (Firestore rejects it)", () => {
  for (const type of ["text", "heading", "list", "check", "table", "callout", "file", "link"] as const) expect(Object.values(newBlock(type))).not.toContain(undefined);
});

it("pages reach the assistant with a working source link", () => {
  const p = { ...page("id1"), title: "Deadlocks", blocks: [text("a", "Coffman conditions")] };
  expect(pageText(p)).toContain("Coffman");
  const doc = buildStudyDocs([], [], [], "2026-12-02", [p])[0];
  expect(doc.text).toContain("Coffman");
  expect(sourceHref(doc.id)).toBe("/pages/id1");
});

it("joins spoken words like a person would", () => {
  expect(joinSpoken("", "hello there")).toBe("Hello there");
  expect(joinSpoken("I said", "hello")).toBe("I said hello");
  expect(joinSpoken("Done.", "next one")).toBe("Done. Next one");
  expect(joinSpoken("text", "   ")).toBe("text");
});
