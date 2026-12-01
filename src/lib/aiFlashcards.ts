/*
  AI-generated flashcards — shared by the server (cleaning the AI's answer)
  and the browser (the review screen). Never trust AI JSON as-is.
*/

export type DraftCard = { front: string; back: string };

export const AI_CARDS_MIN = 3;
export const AI_CARDS_MAX = 20;
export const AI_SOURCE_MAX_CHARS = 15000;

const FRONT_MAX = 300;
const BACK_MAX = 600;

function cleanText(value: unknown, max: number): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

/** Keep only well-formed cards: both sides present, sensible length, no repeated questions. */
export function cleanCards(raw: unknown, maxCards: number): DraftCard[] {
  const list = raw !== null && typeof raw === "object" && Array.isArray((raw as { cards?: unknown }).cards) ? (raw as { cards: unknown[] }).cards : [];
  const seen = new Set<string>();
  const cards: DraftCard[] = [];
  for (const item of list) {
    if (cards.length >= maxCards) break;
    if (item === null || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const front = cleanText(record.front, FRONT_MAX);
    const back = cleanText(record.back, BACK_MAX);
    const key = front.toLowerCase();
    if (front === "" || back === "" || seen.has(key)) continue;
    seen.add(key);
    cards.push({ front, back });
  }
  return cards;
}

/** A whole number between min and max (inclusive), or the fallback. */
export function clampCount(value: unknown, fallback: number): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(AI_CARDS_MAX, Math.max(AI_CARDS_MIN, Math.round(number)));
}
