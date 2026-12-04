"use client";

import { useMemo } from "react";
import { doc, increment, setDoc } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { moveToTrash } from "@/lib/trashStore";
import { useAuth } from "@/components/auth/AuthProvider";
import { useUserCollection } from "@/hooks/useUserCollection";
import type { Card, Deck, ReviewDay } from "@/lib/flashcards";

/*
  All deck/card reading and writing in one place. In Phase 1 this used
  localStorage; now it uses Firestore — and the components didn't change,
  because they only ever called these functions.
*/
export function useFlashcards() {
  const { user } = useAuth();
  const decks = useUserCollection<Deck>("decks");
  const cards = useUserCollection<Card>("cards");
  const reviewDays = useUserCollection<ReviewDay>("reviewDays");

  /** Count one review in today's totals (for the Stats page). increment() is safe across devices. */
  function recordReview(dateKey: string, remembered: boolean) {
    if (!user) return;
    const ref = doc(getDb(), "users", user.uid, "reviewDays", dateKey);
    setDoc(ref, { id: dateKey, reviews: increment(1), remembered: increment(remembered ? 1 : 0) }, { merge: true }).catch((error) =>
      console.error("Could not record review:", error),
    );
  }

  async function deleteDeck(deckId: string) {
    if (!user) return;
    const deck = decks.items.find((item) => item.id === deckId);
    if (!deck) return;
    // The deck AND its cards go to the trash together, so Restore brings back both
    await moveToTrash(user.uid, [
      { collection: "decks", id: deck.id, data: deck },
      ...cards.items.filter((card) => card.deckId === deckId).map((card) => ({ collection: "cards", id: card.id, data: card })),
    ]);
  }

  // Decks put away with an earlier semester are hidden, and their cards don't count as due
  const visibleDecks = useMemo(() => decks.items.filter((deck) => !deck.archivedIn), [decks.items]);
  const visibleCards = useMemo(() => {
    const hidden = new Set(decks.items.filter((deck) => deck.archivedIn).map((deck) => deck.id));
    return cards.items.filter((card) => !hidden.has(card.deckId));
  }, [decks.items, cards.items]);

  return {
    decks: visibleDecks,
    allDecks: decks.items,
    cards: visibleCards,
    reviewDays: reviewDays.items,
    loading: decks.loading || cards.loading,
    addDeck: decks.save,
    deleteDeck,
    addCard: cards.save,
    updateCard: cards.save,
    deleteCard: cards.remove,
    recordReview,
  };
}
