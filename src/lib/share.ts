import type { Card, Deck } from "@/lib/flashcards";
import { createCard, createDeck } from "@/lib/flashcards";
import type { Subject } from "@/lib/subjects";
import { createSubject } from "@/lib/subjects";
import type { SlotType, TimetableSlot } from "@/lib/timetable";
import { createSlot } from "@/lib/timetable";

/*
  Sharing by code: a COPY of a deck or a timetable is saved at shares/{code}.
  A classmate types the code and gets their own copy. Your live data is
  never shared, and you can delete the share any time (Settings).
  Plain functions here; the Firestore reads/writes are in useShares.
*/

export type DeckPayload = { name: string; subject: string; cards: { front: string; back: string }[] };
export type TimetablePayload = {
  subjects: { key: string; name: string; code: string }[];
  slots: { subjectKey: string; day: number; start: string; end: string; type: SlotType; room: string }[];
};

export type Share =
  | { code: string; type: "deck"; title: string; ownerUid: string; ownerName: string; createdAt: string; payload: DeckPayload }
  | { code: string; type: "timetable"; title: string; ownerUid: string; ownerName: string; createdAt: string; payload: TimetablePayload };

// No 0/O or 1/I/L, so codes are easy to read out loud or type from a screenshot
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CODE_LENGTH = 8;

/** A random share code. `random` is injectable so tests can be repeatable. */
export function makeShareCode(random: (max: number) => number = (max) => crypto.getRandomValues(new Uint32Array(1))[0] % max): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[random(ALPHABET.length)];
  return code;
}

/** "abcd 2345-xy" → "ABCD2345" (what people type is cleaned up), or null if it can't be a code. */
export function normaliseCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[^0-9A-Z]/g, "");
  return code.length === CODE_LENGTH && [...code].every((char) => ALPHABET.includes(char)) ? code : null;
}

export function deckPayload(deck: Deck, cards: Card[]): DeckPayload {
  return { name: deck.name, subject: deck.subject, cards: cards.filter((c) => c.deckId === deck.id).map((c) => ({ front: c.front, back: c.back })) };
}

/** A fresh deck + cards for the person importing (new ids, new review schedule). */
export function importDeck(payload: DeckPayload, today: string): { deck: Deck; cards: Card[] } {
  const deck = createDeck(payload.name, payload.subject);
  return { deck, cards: payload.cards.map((card) => createCard(deck.id, card.front, card.back, today)) };
}

export function timetablePayload(subjects: Subject[], slots: TimetableSlot[]): TimetablePayload {
  const used = subjects.filter((subject) => slots.some((slot) => slot.subjectId === subject.id));
  return {
    subjects: used.map((subject) => ({ key: subject.id, name: subject.name, code: subject.code })),
    slots: slots
      .filter((slot) => used.some((subject) => subject.id === slot.subjectId))
      .map((slot) => ({ subjectKey: slot.subjectId, day: slot.day, start: slot.start, end: slot.end, type: slot.type, room: slot.room })),
  };
}

/**
 * Turn a shared timetable into the importer's own subjects and slots.
 * Subjects they already have (same code, or same name) are reused, not duplicated.
 */
export function importTimetable(payload: TimetablePayload, existing: Subject[]): { newSubjects: Subject[]; slots: TimetableSlot[] } {
  const newSubjects: Subject[] = [];
  const idFor = new Map<string, string>(); // shared subject key → importer's subject id
  for (const shared of payload.subjects) {
    const match =
      existing.find((s) => shared.code !== "" && s.code.toLowerCase() === shared.code.toLowerCase()) ??
      existing.find((s) => s.name.toLowerCase() === shared.name.toLowerCase());
    if (match) {
      idFor.set(shared.key, match.id);
    } else {
      const subject = createSubject({ name: shared.name, code: shared.code, faculty: "", credits: null, minAttendance: null });
      newSubjects.push(subject);
      idFor.set(shared.key, subject.id);
    }
  }
  const slots = payload.slots
    .filter((slot) => idFor.has(slot.subjectKey))
    .map((slot) => createSlot({ subjectId: idFor.get(slot.subjectKey) ?? "", day: slot.day, start: slot.start, end: slot.end, type: slot.type, room: slot.room }));
  return { newSubjects, slots };
}
