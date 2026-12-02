import { addDays } from "@/lib/dates";

/*
  The 5 building blocks (Phase 4) — types and plain logic, no UI.
  Each lives in its own Firestore collection under users/{uid}/:
    notes, practice, board, readings, logbook
  Every item can point to a subject with subjectId (null = not tied to one).
*/

// ---------- Notes ----------
/** A file attached to a note: the file is in Firebase Storage, its text is kept here for search and the AI. */
export type NoteAttachment = {
  id: string;
  name: string;
  path: string; // where it is in Storage: users/{uid}/notes/{noteId}/{id}-{name}
  contentType: string;
  size: number; // bytes
  uploadedAt: string;
  text: string; // extracted text ("" if none could be read)
};

export const MAX_ATTACHMENTS = 8;

export type Note = {
  id: string;
  template: string; // id from src/config/noteTemplates.ts
  title: string;
  subjectId: string | null;
  sections: Record<string, string>; // section key → text, e.g. { facts: "...", issue: "..." }
  attachments?: NoteAttachment[]; // missing on older notes = none
  createdAt: string;
  updatedAt: string;
};

/** All the note's text in one string — used for search and for the AI assistant. */
export function noteText(note: Note): string {
  const attachmentText = (note.attachments ?? []).map((file) => `[${file.name}]\n${file.text}`);
  return [note.title, ...Object.values(note.sections), ...attachmentText].join("\n").trim();
}

/** 1234567 → "1.2 MB" */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ---------- Practice ----------
export type PracticeLog = {
  id: string;
  kind: string; // from the field profile, e.g. "Coding problems"
  date: string; // "YYYY-MM-DD"
  count: number; // how many done
  correct: number | null; // how many right, if it applies
  level?: string; // e.g. "Easy" / "Medium" / "Hard" — the levels come from your field skin
  subjectId: string | null;
  note: string;
  createdAt: string;
};

/** Total questions done in the 7 days ending today. */
export function practiceThisWeek(logs: PracticeLog[], today: string): number {
  const weekStart = addDays(today, -6);
  return logs.filter((log) => log.date >= weekStart && log.date <= today).reduce((sum, log) => sum + log.count, 0);
}

/** Accuracy over the logs that recorded "correct", or null if none did. */
export function practiceAccuracy(logs: PracticeLog[]): number | null {
  const scored = logs.filter((log) => log.correct !== null && log.count > 0);
  const done = scored.reduce((sum, log) => sum + log.count, 0);
  if (done === 0) return null;
  const correct = scored.reduce((sum, log) => sum + (log.correct ?? 0), 0);
  return correct / done;
}

/** Days in a row (ending today or yesterday) with at least one practice log. */
export function practiceStreak(logs: PracticeLog[], today: string): number {
  const days = new Set(logs.map((log) => log.date));
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

// ---------- Board (kanban) ----------
export type BoardStatus = "todo" | "doing" | "done";
export const boardColumns: { status: BoardStatus; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "doing", label: "Doing" },
  { status: "done", label: "Done" },
];

export type BoardItem = {
  id: string;
  title: string;
  status: BoardStatus;
  dueDate: string | null;
  subjectId: string | null;
  link: string; // e.g. a GitHub repo or slides
  notes: string;
  order: number; // position inside its column (smaller = higher)
  createdAt: string;
};

/** The column to the left or right, or null at the edge. */
export function neighbourStatus(status: BoardStatus, direction: -1 | 1): BoardStatus | null {
  const index = boardColumns.findIndex((column) => column.status === status);
  return boardColumns[index + direction]?.status ?? null;
}

/** Items of one column in display order. */
export function columnItems(items: BoardItem[], status: BoardStatus): BoardItem[] {
  return items.filter((item) => item.status === status).sort((a, b) => a.order - b.order);
}

/** Unfinished items due within `days` days (including overdue), soonest first. */
export function boardDueSoon(items: BoardItem[], today: string, days: number): BoardItem[] {
  const limit = addDays(today, days);
  return items
    .filter((item) => item.status !== "done" && item.dueDate !== null && item.dueDate <= limit)
    .sort((a, b) => ((a.dueDate ?? "") < (b.dueDate ?? "") ? -1 : 1));
}

// ---------- Reading list ----------
export type ReadingKind = "book" | "article" | "case" | "paper" | "video" | "other";
export type ReadingStatus = "toRead" | "reading" | "done";
export const readingKindLabels: Record<ReadingKind, string> = {
  book: "Book",
  article: "Article",
  case: "Case",
  paper: "Paper",
  video: "Video",
  other: "Other",
};
export const readingStatusLabels: Record<ReadingStatus, string> = {
  toRead: "To read",
  reading: "Reading",
  done: "Done",
};

export type Reading = {
  id: string;
  title: string;
  author: string;
  kind: ReadingKind;
  status: ReadingStatus;
  subjectId: string | null;
  link: string;
  notes: string;
  createdAt: string;
};

// ---------- Logbook ----------
export type LogEntry = {
  id: string;
  kind: string; // from the field profile, e.g. "Clinical posting"
  date: string;
  title: string; // e.g. "Medicine ward" or "Experiment 4"
  hours: number | null;
  subjectId: string | null;
  notes: string;
  createdAt: string;
};

/** Total hours logged (entries without hours count as 0). */
export function totalHours(entries: LogEntry[]): number {
  return entries.reduce((sum, entry) => sum + (entry.hours ?? 0), 0);
}

// ---------- shared ----------
/** Turn "  4 " into 4, "" into null; anything invalid becomes undefined so the form can show an error. */
export function parseOptionalNumber(text: string, min: number, max: number): number | null | undefined {
  if (text.trim() === "") return null;
  const value = Number(text);
  if (Number.isNaN(value) || value < min || value > max) return undefined;
  return value;
}

/** Only allow http(s) links, so a saved link can never run code (e.g. "javascript:..."). */
export function safeLink(text: string): string {
  const trimmed = text.trim();
  if (trimmed === "") return "";
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}
