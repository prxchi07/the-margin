"use client";

import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import Link from "next/link";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useToday } from "@/hooks/useToday";
import { createDeck, isDue, isNew } from "@/lib/flashcards";

const inputClasses =
  "rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

export default function DeckList() {
  const { decks, cards, loading, addDeck } = useFlashcards();
  const today = useToday();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [error, setError] = useState("");

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "") {
      setError("Enter a deck name first.");
      return;
    }
    addDeck(createDeck(name, subject));
    setName("");
    setSubject("");
    setError("");
  }

  if (today === null || loading) {
    return <p className="text-sm text-text-muted">Loading your decks…</p>;
  }

  const totalDue = cards.filter((card) => isDue(card, today)).length;

  return (
    <>
      <form onSubmit={handleCreate} className="mb-6 rounded-card border border-border bg-surface p-4">
        <p className="kicker mb-3 border-b border-ink pb-1">New deck</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError("");
            }}
            placeholder="Deck name, e.g. DBMS unit 3"
            aria-label="Deck name"
            className={`${inputClasses} flex-1`}
          />
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Subject (optional)"
            aria-label="Subject"
            className={inputClasses}
          />
          <button type="submit" className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90">
            Create
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </form>

      {decks.length === 0 ? (
        <div className="rounded-card border border-border bg-surface">
          <EmptyState>Create your first deck above, then add cards to it.</EmptyState>
        </div>
      ) : (
        <>
          <p className="mb-2 text-sm text-text-muted">
            {totalDue === 0 ? "No cards due today." : `${totalDue} ${totalDue === 1 ? "card" : "cards"} due today across all decks.`}
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* oldest deck first; Firestore doesn't keep insertion order */}
            {[...decks].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)).map((deck) => {
              const deckCards = cards.filter((card) => card.deckId === deck.id);
              const dueCount = deckCards.filter((card) => isDue(card, today)).length;
              const newCount = deckCards.filter(isNew).length;
              return (
                <li key={deck.id}>
                  <Link
                    href={`/flashcards/${deck.id}`}
                    className="tilt-card block rounded-card border border-border bg-surface p-4 hover:border-accent"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-2xl leading-tight">{deck.name}</p>
                      {dueCount > 0 && (
                        <span className="shrink-0 rounded-control bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                          {dueCount} due
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-text-muted">
                      {deck.subject && `${deck.subject} · `}
                      {deckCards.length} {deckCards.length === 1 ? "card" : "cards"}
                      {newCount > 0 && ` · ${newCount} new`}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
