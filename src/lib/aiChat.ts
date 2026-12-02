import type { SourceDoc } from "@/lib/retrieval";

/*
  The assistant's request shape, shared by browser and server, plus the
  server-side checks that keep requests a sensible size.
*/

export type ChatMessage = { role: "user" | "assistant"; text: string };

/** Marks an error message inside a streamed answer (a character that never appears in normal text). */
export const CHAT_ERROR_MARK = "\u0000ERROR:";
export type ChatSource = { n: number; title: string; docId: string };

export const CHAT_LIMITS = {
  messages: 12, // only the latest messages are sent
  messageChars: 4000,
  docs: 400,
  docChars: 20000,
  totalDocChars: 400000,
};

/** Validated conversation, or null if the input is unusable. The last message must be the user's. */
export function cleanMessages(raw: unknown): ChatMessage[] | null {
  if (!Array.isArray(raw)) return null;
  const messages: ChatMessage[] = [];
  for (const item of raw.slice(-CHAT_LIMITS.messages)) {
    if (item === null || typeof item !== "object") return null;
    const { role, text } = item as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof text !== "string" || text.trim() === "") return null;
    messages.push({ role, text: text.slice(0, CHAT_LIMITS.messageChars) });
  }
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return null;
  return messages;
}

/** Validated source documents (wrong items are skipped; total size is capped). */
export function cleanDocs(raw: unknown): SourceDoc[] {
  if (!Array.isArray(raw)) return [];
  const docs: SourceDoc[] = [];
  let total = 0;
  for (const item of raw.slice(0, CHAT_LIMITS.docs)) {
    if (item === null || typeof item !== "object") continue;
    const { id, title, text } = item as Record<string, unknown>;
    if (typeof id !== "string" || typeof title !== "string" || typeof text !== "string") continue;
    const cut = text.slice(0, CHAT_LIMITS.docChars);
    if (total + cut.length > CHAT_LIMITS.totalDocChars) break;
    total += cut.length;
    docs.push({ id: id.slice(0, 100), title: title.slice(0, 200), text: cut });
  }
  return docs;
}

/** A saved conversation (users/{uid}/chats/{id}). Long chats keep only the latest turns. */
export type SavedChat = {
  id: string;
  title: string;
  turns: (ChatMessage & { sources?: ChatSource[] })[];
  updatedAt: string;
};
export const SAVED_TURNS_MAX = 40;
