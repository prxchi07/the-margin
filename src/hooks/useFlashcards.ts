"use client";

import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { Card, Deck } from "@/lib/flashcards";

const NO_DECKS: Deck[] = [];
const NO_CARDS: Card[] = [];

/*
  All deck/card reading and writing in one place, so the decks page and the
  deck page can't drift apart. In Phase 2 only this file changes when the
  data moves to Firestore — the components keep calling the same functions.
*/
export function useFlashcards() {
  const [decks, setDecks] = useLocalStorage<Deck[]>("studyhub.decks", NO_DECKS);
  const [cards, setCards] = useLocalStorage<Card[]>("studyhub.cards", NO_CARDS);

  return {
    decks,
    cards,
    addDeck: (deck: Deck) => setDecks([...decks, deck]),
    deleteDeck: (deckId: string) => {
      // Delete the deck AND its cards, otherwise orphan cards would linger in storage
      setDecks(decks.filter((deck) => deck.id !== deckId));
      setCards(cards.filter((card) => card.deckId !== deckId));
    },
    addCard: (card: Card) => setCards([...cards, card]),
    updateCard: (updated: Card) => setCards(cards.map((card) => (card.id === updated.id ? updated : card))),
    deleteCard: (cardId: string) => setCards(cards.filter((card) => card.id !== cardId)),
  };
}
