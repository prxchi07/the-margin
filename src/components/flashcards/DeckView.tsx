"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useToday } from "@/hooks/useToday";
import type { Card } from "@/lib/flashcards";
import { createCard, dueCards, isNew } from "@/lib/flashcards";
import PageHeader from "@/components/PageHeader";
import CardForm from "./CardForm";
import CardRow from "./CardRow";
import ReviewSession from "./ReviewSession";
import AiCardGenerator from "./AiCardGenerator";
import ShareButton from "@/components/share/ShareButton";
import { deckPayload } from "@/lib/share";

type DeckViewProps = {
  // The deck id from the URL. Next.js hands it over as a Promise
  // (a value that arrives later); use() waits for it.
  params: Promise<{ deckId: string }>;
};

export default function DeckView({ params }: DeckViewProps) {
  const { deckId } = use(params);
  const router = useRouter();
  const { decks, cards, loading, addCard, updateCard, deleteCard, deleteDeck, recordReview } = useFlashcards();
  const today = useToday();
  // When a review starts we freeze the list of due cards for that session
  const [reviewCards, setReviewCards] = useState<Card[] | null>(null);

  if (today === null || loading) {
    return <p className="text-sm text-text-muted">Loading deck…</p>;
  }

  const deck = decks.find((d) => d.id === deckId);
  if (!deck) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-sm">
        <p>This deck doesn&apos;t exist (it may have been deleted).</p>
        <Link href="/flashcards" className="mt-2 inline-block text-accent">
          Back to all decks
        </Link>
      </div>
    );
  }

  const deckCards = cards
    .filter((card) => card.deckId === deckId)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1)); // in the order you added them
  const due = dueCards(deckCards, today);

  if (reviewCards !== null) {
    return (
      <>
        <PageHeader title={deck.name} subtitle="Review" />
        <ReviewSession
          startingCards={reviewCards}
          allCards={cards}
          today={today}
          onUpdateCard={updateCard}
          onReviewed={(remembered) => recordReview(today, remembered)}
          onExit={() => setReviewCards(null)}
        />
      </>
    );
  }

  function handleDeleteDeck() {
    if (deck && window.confirm(`Delete "${deck.name}" and all ${deckCards.length} of its cards? You can get them back from the Trash for 30 days.`)) {
      deleteDeck(deckId);
      router.push("/flashcards"); // go back to the list after deleting
    }
  }

  return (
    <>
      <Link href="/flashcards" className="mb-2 inline-block text-sm text-text-muted hover:text-text">
        ← All decks
      </Link>
      <PageHeader title={deck.name} subtitle={deck.subject || undefined} />

      {/* Summary + review button */}
      <div className="mb-6 flex flex-col gap-3 rounded-card border border-border bg-surface p-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 gap-6 text-sm">
          <p><span className="font-display text-3xl">{deckCards.length}</span> <span className="text-text-muted">cards</span></p>
          <p><span className="font-display text-3xl">{due.length}</span> <span className="text-text-muted">due</span></p>
          <p><span className="font-display text-3xl">{deckCards.filter(isNew).length}</span> <span className="text-text-muted">new</span></p>
        </div>
        {due.length > 0 ? (
          <button
            type="button"
            onClick={() => setReviewCards(due)}
            className="rounded-control bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:opacity-90"
          >
            Review {due.length} {due.length === 1 ? "card" : "cards"}
          </button>
        ) : (
          <p className="text-sm text-text-muted">{deckCards.length === 0 ? "Add cards below to start." : "All caught up for today."}</p>
        )}
      </div>

      <div className="mb-6 rounded-card border border-border bg-surface p-4">
        <p className="kicker mb-3 border-b border-ink pb-1">Add a card</p>
        <CardForm submitLabel="Add card" onSubmit={(front, back) => addCard(createCard(deckId, front, back, today))} />
      </div>

      {/* AI drafts cards; only the ones you keep are added (same createCard as the manual form) */}
      <AiCardGenerator onAdd={(drafts) => drafts.forEach((draft) => addCard(createCard(deckId, draft.front, draft.back, today)))} />

      {deckCards.length > 0 && (
        <div className="rounded-card border border-border bg-surface px-4">
          <ul>
            {deckCards.map((card) => (
              <CardRow key={card.id} card={card} today={today} onUpdate={updateCard} onDelete={deleteCard} />
            ))}
          </ul>
        </div>
      )}

      {deckCards.length > 0 && (
        <div className="mt-6">
          <ShareButton type="deck" title={deck.name} makePayload={() => deckPayload(deck, cards)} />
        </div>
      )}

      <button type="button" onClick={handleDeleteDeck} className="mt-6 block text-sm text-text-muted hover:text-danger">
        Delete deck
      </button>
    </>
  );
}
