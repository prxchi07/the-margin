import type { NoteAttachment } from "@/lib/blocks";

/*
  Pages — free-form documents made of simple blocks, inside a subject, inside
  another page, or on their own. Stored in users/{uid}/pages/{id}.
  This file is plain logic (no UI): each edit takes a list of blocks and
  returns a NEW list, which makes undo and testing easy.
*/

export type BlockType = "text" | "heading" | "list" | "check" | "table" | "callout" | "file" | "link";

export type PageBlock = {
  id: string;
  type: BlockType;
  text: string; // "" for tables, files and links
  done?: boolean; // checklist only
  rows?: { cells: string[] }[]; // table only (Firestore can't store a list inside a list, so each row is an object)
  total?: boolean; // table only: show a row adding up the number columns
  fileId?: string; // file only: which attachment of the page
  pageId?: string; // link only: which page it opens
};

export type Page = {
  id: string;
  title: string;
  subjectId: string | null;
  parentId: string | null; // the page it's inside, null = top level
  blocks: PageBlock[];
  attachments?: NoteAttachment[]; // same shape as note attachments
  createdAt: string;
  updatedAt: string;
};

export const MAX_PAGE_CHARS = 300_000; // keeps a page well under Firestore's 1 MB limit for one document
const MAX_ROWS = 200; // a log can get long
const MAX_COLUMNS = 12;

// ---------- creating ----------

export function newBlock(type: BlockType, extra: Partial<PageBlock> = {}): PageBlock {
  const base: PageBlock = { id: crypto.randomUUID(), type, text: "" };
  if (type === "check") base.done = false;
  if (type === "table") base.rows = [{ cells: ["", ""] }, { cells: ["", ""] }];
  return { ...base, ...extra };
}

export function createPage(input: { title?: string; subjectId: string | null; parentId: string | null; blocks?: PageBlock[] }): Page {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: input.title ?? "",
    subjectId: input.subjectId,
    parentId: input.parentId,
    blocks: input.blocks ?? [newBlock("text")],
    createdAt: now,
    updatedAt: now,
  };
}

// ---------- editing blocks ----------

export function changeBlock(blocks: PageBlock[], id: string, changes: Partial<PageBlock>): PageBlock[] {
  return blocks.map((block) => (block.id === id ? { ...block, ...changes } : block));
}

/** Put `added` straight after the block with this id (or at the end). */
export function insertAfter(blocks: PageBlock[], id: string | null, ...added: PageBlock[]): PageBlock[] {
  const index = blocks.findIndex((block) => block.id === id);
  const at = index === -1 ? blocks.length : index + 1;
  return [...blocks.slice(0, at), ...added, ...blocks.slice(at)];
}

/** A page always keeps at least one block, so there's somewhere to type. */
export function removeBlock(blocks: PageBlock[], id: string): PageBlock[] {
  const rest = blocks.filter((block) => block.id !== id);
  return rest.length === 0 ? [newBlock("text")] : rest;
}

/** Undo a delete: back under the block it was under (null = at the top). */
export function putBack(blocks: PageBlock[], block: PageBlock, afterId: string | null): PageBlock[] {
  return afterId === null ? [block, ...blocks] : insertAfter(blocks, afterId, block);
}

export function moveBlock(blocks: PageBlock[], id: string, direction: -1 | 1): PageBlock[] {
  const from = blocks.findIndex((block) => block.id === id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= blocks.length) return blocks;
  const next = [...blocks];
  [next[from], next[to]] = [next[to], next[from]]; // swap the two
  return next;
}

/** Enter: split the text at the cursor. Lists continue; an empty list item ends the list. */
export function splitBlock(blocks: PageBlock[], id: string, cursor: number): { blocks: PageBlock[]; focusId: string } {
  const block = blocks.find((b) => b.id === id);
  if (!block) return { blocks, focusId: id };
  const isList = block.type === "list" || block.type === "check";
  if (isList && block.text.trim() === "") return { blocks: changeBlock(blocks, id, { type: "text" }), focusId: id };
  const next = newBlock(isList ? block.type : "text", { text: block.text.slice(cursor) });
  return { blocks: insertAfter(changeBlock(blocks, id, { text: block.text.slice(0, cursor) }), id, next), focusId: next.id };
}

const isWriting = (block: PageBlock) => ["text", "heading", "list", "check", "callout"].includes(block.type);

/** Backspace at the very start: first become plain text, then join the block above. */
export function backspaceAtStart(blocks: PageBlock[], id: string): { blocks: PageBlock[]; focusId: string; cursor: number } | null {
  const index = blocks.findIndex((b) => b.id === id);
  if (index === -1) return null;
  const block = blocks[index];
  if (block.type !== "text") return { blocks: changeBlock(blocks, id, { type: "text" }), focusId: id, cursor: 0 };
  const above = blocks[index - 1];
  if (!above || !isWriting(above)) return null;
  const joined = changeBlock(blocks, above.id, { text: above.text + block.text });
  return { blocks: joined.filter((b) => b.id !== id), focusId: above.id, cursor: above.text.length };
}

/** Typing "- ", "# ", "[] " or "> " at the start turns a text block into that kind (optional shortcuts). */
export function typedShortcut(text: string): { type: BlockType; text: string } | null {
  const shortcuts: [string, BlockType][] = [["- ", "list"], ["* ", "list"], ["# ", "heading"], ["[] ", "check"], ["[ ] ", "check"], ["> ", "callout"]];
  for (const [start, type] of shortcuts) if (text.startsWith(start)) return { type, text: text.slice(start.length) };
  return null;
}

// ---------- tables ----------

export function setCell(rows: { cells: string[] }[], row: number, column: number, text: string): { cells: string[] }[] {
  return rows.map((r, i) => (i === row ? { cells: r.cells.map((cell, j) => (j === column ? text : cell)) } : r));
}
export function resizeTable(rows: { cells: string[] }[], rowCount: number, columnCount: number): { cells: string[] }[] {
  const height = Math.max(1, Math.min(MAX_ROWS, rowCount));
  const width = Math.max(1, Math.min(MAX_COLUMNS, columnCount));
  return Array.from({ length: height }, (_, i) => ({ cells: Array.from({ length: width }, (_, j) => rows[i]?.cells[j] ?? "") }));
}

/** For each column: the sum of its numbers, or null if it isn't a column of numbers. The first row is headings. */
export function columnTotals(rows: { cells: string[] }[]): (number | null)[] {
  return (rows[0]?.cells ?? []).map((_, column) => {
    const filled = rows.slice(1).map((row) => row.cells[column]?.trim() ?? "").filter((cell) => cell !== "");
    const numbers = filled.map(Number);
    if (filled.length === 0 || numbers.some((n) => !Number.isFinite(n))) return null;
    return Math.round(numbers.reduce((sum, n) => sum + n, 0) * 100) / 100; // avoids 0.30000000000000004
  });
}

// ---------- the page tree ----------

const byTitle = (a: Page, b: Page) => (a.title || "Untitled").localeCompare(b.title || "Untitled");

/** The pages directly inside `parentId`. Pages whose parent was deleted count as top level, so none is ever lost. */
export function childPages(pages: Page[], parentId: string | null): Page[] {
  const ids = new Set(pages.map((page) => page.id));
  return pages.filter((page) => (page.parentId !== null && ids.has(page.parentId) ? page.parentId : null) === parentId).sort(byTitle);
}

/** From the top-level page down to this one, for the breadcrumb. */
export function pagePath(pages: Page[], id: string): Page[] {
  const path: Page[] = [];
  let current = pages.find((page) => page.id === id);
  while (current && !path.includes(current)) {
    path.unshift(current); // add to the front
    const parentId: string | null = current.parentId;
    current = pages.find((page) => page.id === parentId);
  }
  return path;
}

/** A page can't go inside itself or inside one of its own sub-pages. */
export function possibleParents(pages: Page[], id: string): Page[] {
  return pages.filter((page) => !pagePath(pages, page.id).some((step) => step.id === id)).sort(byTitle);
}

/** Top-level pages of one subject (a sub-page is shown under its parent, unless the parent is in another subject). */
export function subjectPages(pages: Page[], subjectId: string): Page[] {
  const inSubject = pages.filter((page) => page.subjectId === subjectId);
  return inSubject.filter((page) => !inSubject.some((other) => other.id === page.parentId)).sort(byTitle);
}

// ---------- as plain text (search, AI assistant) ----------

export function blockText(block: PageBlock): string {
  switch (block.type) {
    case "heading": return `# ${block.text}`;
    case "list": return `- ${block.text}`;
    case "check": return `- ${block.text}${block.done ? " (done)" : " (not done)"}`;
    case "table": return (block.rows ?? []).map((row) => row.cells.join(" | ")).join("\n");
    case "file":
    case "link": return "";
    default: return block.text;
  }
}

export function pageText(page: Page): string {
  const files = (page.attachments ?? []).map((file) => `[${file.name}]\n${file.text}`);
  return [page.title, ...page.blocks.map(blockText), ...files].filter(Boolean).join("\n").trim();
}

export function pageSize(blocks: PageBlock[]): number {
  return JSON.stringify(blocks).length;
}
