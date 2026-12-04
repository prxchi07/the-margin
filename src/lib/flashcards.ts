import type { ReviewState } from "@/lib/sm2";
import { newReviewState } from "@/lib/sm2";

/*
  Decks and cards — plain logic, no UI.
  Cards are kept in ONE list (not inside each deck), each pointing to its
  deck with deckId. That's the plan's data model: "all cards due today,
  across every deck" becomes a single filter.
*/

export type Deck = {
  id: string;
  name: string;
  subject: string;
  createdAt: string;
  archivedIn?: string; // put away with that semester: hidden, and its cards aren't due
};

// "&" combines two types: a Card has its own fields PLUS all of ReviewState's.
// Like a class that implements an interface in Java.
export type Card = {
  id: string;
  deckId: string;
  front: string; // question
  back: string; // answer
  createdAt: string;
  lastReviewedAt: string | null;
} & ReviewState;

export function createDeck(name: string, subject: string): Deck {
  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    subject: subject.trim(),
    createdAt: new Date().toISOString(),
  };
}

export function createCard(deckId: string, front: string, back: string, today: string): Card {
  return {
    id: crypto.randomUUID(),
    deckId,
    front: front.trim(),
    back: back.trim(),
    createdAt: new Date().toISOString(),
    lastReviewedAt: null,
    ...newReviewState(today), // ease 2.5, due today
  };
}

/** A card is due on or after its due date. */
export function isDue(card: Card, today: string): boolean {
  return card.dueDate <= today;
}

/** Never reviewed successfully or unsuccessfully yet. */
export function isNew(card: Card): boolean {
  return card.lastReviewedAt === null;
}

/** Due cards in review order: most overdue first, then oldest first. */
export function dueCards(cards: Card[], today: string): Card[] {
  return cards
    .filter((card) => isDue(card, today))
    .sort((a, b) => {
      if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
      return a.createdAt < b.createdAt ? -1 : 1;
    });
}

/** One day's review totals, stored at users/{uid}/reviewDays/{dateKey} (for the Stats page). */
export type ReviewDay = {
  id: string; // the date key, "YYYY-MM-DD"
  reviews: number;
  remembered: number; // every grade except "Again"
};
