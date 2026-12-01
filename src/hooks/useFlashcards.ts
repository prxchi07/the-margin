"use client";

import { doc, writeBatch } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAuth } from "@/components/auth/AuthProvider";
import { useUserCollection } from "@/hooks/useUserCollection";
import type { Card, Deck } from "@/lib/flashcards";

// Firestore allows at most 500 writes in one batch; stay safely under it.
const BATCH_LIMIT = 400;

/*
  All deck/card reading and writing in one place. In Phase 1 this used
  localStorage; now it uses Firestore — and the components didn't change,
  because they only ever called these functions.
*/
export function useFlashcards() {
  const { user } = useAuth();
  const decks = useUserCollection<Deck>("decks");
  const cards = useUserCollection<Card>("cards");

  async function deleteDeck(deckId: string) {
    if (!user) return;
    const db = getDb();
    // Delete the deck AND its cards. A "batch" applies many writes all-or-nothing.
    const refs = [
      doc(db, "users", user.uid, "decks", deckId),
      ...cards.items.filter((card) => card.deckId === deckId).map((card) => doc(db, "users", user.uid, "cards", card.id)),
    ];
    for (let start = 0; start < refs.length; start += BATCH_LIMIT) {
      const batch = writeBatch(db);
      refs.slice(start, start + BATCH_LIMIT).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
  }

  return {
    decks: decks.items,
    cards: cards.items,
    loading: decks.loading || cards.loading,
    addDeck: decks.save,
    deleteDeck,
    addCard: cards.save,
    updateCard: cards.save,
    deleteCard: cards.remove,
  };
}
