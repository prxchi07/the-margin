/*
  Trash rules (no database, so they're easy to test). Deleting something moves
  a copy into users/{uid}/trash, where it stays for 30 days.
*/
export const TRASH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const PART_CHARS = 600_000; // keeps each trash document well under Firestore's 1 MB

export type TrashItem = { collection: string; id: string; data: Record<string, unknown> };

/** One trash document. Something big (a subject with years of attendance) is split into several parts with one groupId. */
export type TrashDoc = {
  id: string;
  groupId: string;
  part: number;
  title: string;
  kind: string; // the collection of the main thing
  deletedAt: string;
  payload: string; // the items as JSON (text, so Firestore doesn't index every field inside)
};

export type TrashGroup = { groupId: string; title: string; kind: string; deletedAt: string; parts: TrashDoc[] };

export const kindLabels: Record<string, string> = {
  tasks: "Task", decks: "Deck", cards: "Card", subjects: "Subject", timetable: "Class time", notes: "Note", pages: "Page",
  practice: "Practice", board: "Board card", readings: "Reading", logbook: "Log entry", chats: "Chat",
};

/** A name to show for a deleted thing, whatever kind it is. */
export function titleOf(item: TrashItem): string {
  for (const field of ["title", "name", "front", "kind", "start"]) {
    const value = item.data[field];
    if (typeof value === "string" && value.trim() !== "") return value.trim().slice(0, 80);
  }
  return "Untitled";
}

/** Pack items into one or more trash documents. The first item is the main one (it gives the name). */
export function packTrash(items: TrashItem[], groupId: string, deletedAt: string): TrashDoc[] {
  const groups: TrashItem[][] = [];
  let size = Infinity; // forces the first group to be created
  for (const item of items) {
    const length = JSON.stringify(item).length;
    if (size + length > PART_CHARS) {
      groups.push([]);
      size = 0;
    }
    groups[groups.length - 1].push(item);
    size += length;
  }
  return groups.map((group, part) => ({
    id: `${groupId}-${part}`, groupId, part, title: titleOf(items[0]), kind: items[0].collection, deletedAt, payload: JSON.stringify(group),
  }));
}

/** The items inside; a damaged document gives none instead of crashing. */
export function unpackTrash(doc: TrashDoc): TrashItem[] {
  try {
    const items = JSON.parse(doc.payload) as TrashItem[];
    return Array.isArray(items) ? items.filter((item) => item && typeof item.collection === "string" && typeof item.id === "string" && item.data !== null && typeof item.data === "object") : [];
  } catch {
    return [];
  }
}

/** Trash documents as one entry per deleted thing, newest first. */
export function groupTrash(docs: TrashDoc[]): TrashGroup[] {
  const groups = new Map<string, TrashGroup>();
  for (const doc of [...docs].sort((a, b) => a.part - b.part)) {
    const group = groups.get(doc.groupId);
    if (group) group.parts.push(doc);
    else groups.set(doc.groupId, { groupId: doc.groupId, title: doc.title, kind: doc.kind, deletedAt: doc.deletedAt, parts: [doc] });
  }
  return [...groups.values()].sort((a, b) => (a.deletedAt < b.deletedAt ? 1 : -1));
}

export function daysLeft(deletedAt: string, now: number): number {
  return Math.max(0, Math.ceil(TRASH_DAYS - (now - Date.parse(deletedAt)) / DAY_MS));
}

/** Anything deleted before this moment has expired. */
export function expiryCutoff(now: number): string {
  return new Date(now - TRASH_DAYS * DAY_MS).toISOString();
}

/** Uploaded files belonging to these items, to remove when they're gone for good. Only ever this person's own files. */
export function filesIn(items: TrashItem[], uid: string): string[] {
  return items.flatMap((item) => {
    const attachments = Array.isArray(item.data.attachments) ? (item.data.attachments as { path?: unknown }[]) : [];
    return attachments.map((file) => file?.path).filter((path): path is string => typeof path === "string" && path.startsWith(`users/${uid}/notes/`) && !path.includes(".."));
  });
}
