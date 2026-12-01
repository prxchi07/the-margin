"use client";

import { useEffect, useEffectEvent, useState } from "react";
import type { Card } from "@/lib/flashcards";
import type { Grade } from "@/lib/sm2";
import { formatInterval, nextIntervals, review } from "@/lib/sm2";

type ReviewSessionProps = {
  startingCards: Card[]; // the cards that were due when the session started
  allCards: Card[]; // live list, so we always grade the latest version of a card
  today: string;
  onUpdateCard: (card: Card) => void;
  onReviewed: (remembered: boolean) => void; // counted for the Stats page
  onExit: () => void;
};

const gradeButtons: { grade: Grade; label: string; key: string }[] = [
  { grade: "again", label: "Again", key: "1" },
  { grade: "hard", label: "Hard", key: "2" },
  { grade: "good", label: "Good", key: "3" },
  { grade: "easy", label: "Easy", key: "4" },
];

export default function ReviewSession({ startingCards, allCards, today, onUpdateCard, onReviewed, onExit }: ReviewSessionProps) {
  // The queue holds card ids still to review. "Again" puts a card at the back.
  // useState(() => …) computes the starting value only once, on the first render.
  const [queue, setQueue] = useState<string[]>(() => startingCards.map((card) => card.id));
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [againCount, setAgainCount] = useState(0);

  const currentCard = allCards.find((card) => card.id === queue[0]) ?? null;

  function grade(choice: Grade) {
    if (currentCard === null) return;
    onUpdateCard({
      ...currentCard,
      ...review(currentCard, choice, today), // new ease / interval / due date
      lastReviewedAt: new Date().toISOString(),
    });
    onReviewed(choice !== "again");

    const [, ...rest] = queue; // "destructuring": skip the first id, keep the rest
    setQueue(choice === "again" ? [...rest, currentCard.id] : rest);
    setShowAnswer(false);
    setReviewedCount(reviewedCount + 1);
    if (choice === "again") setAgainCount(againCount + 1);
  }

  // Keyboard shortcuts: Space/Enter shows the answer, 1–4 picks a grade.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (currentCard === null) return;
    if (!showAnswer && (event.key === " " || event.key === "Enter")) {
      event.preventDefault(); // stop Space from scrolling the page
      setShowAnswer(true);
      return;
    }
    const button = gradeButtons.find((b) => b.key === event.key);
    if (showAnswer && button) grade(button.grade);
  });

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // ----- finished -----
  if (currentCard === null) {
    const correct = reviewedCount - againCount;
    const accuracy = reviewedCount === 0 ? 0 : Math.round((correct / reviewedCount) * 100);
    return (
      <div className="rounded-card border border-border bg-surface p-8 text-center">
        <p className="text-lg font-semibold">Session complete</p>
        <p className="mt-2 text-sm text-text-muted">
          {reviewedCount} {reviewedCount === 1 ? "review" : "reviews"} · {accuracy}% remembered
        </p>
        <button type="button" onClick={onExit} className="mt-6 rounded-control bg-accent px-5 py-2 text-sm font-medium text-white hover:opacity-90">
          Back to deck
        </button>
      </div>
    );
  }

  // ----- reviewing -----
  const intervals = nextIntervals(currentCard);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-sm text-text-muted">
        <span>{queue.length} left</span>
        <button type="button" onClick={onExit} className="hover:text-text">
          End session
        </button>
      </div>

      <div className="rounded-card border border-border bg-surface p-8 text-center">
        <p className="text-xs text-text-muted">Question</p>
        <p className="mt-2 whitespace-pre-line text-lg">{currentCard.front}</p>
        {showAnswer && (
          <>
            <hr className="my-6 border-border" />
            <p className="text-xs text-text-muted">Answer</p>
            <p className="mt-2 whitespace-pre-line">{currentCard.back}</p>
          </>
        )}
      </div>

      {showAnswer ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {gradeButtons.map(({ grade: choice, label, key }) => (
            <button
              key={choice}
              type="button"
              onClick={() => grade(choice)}
              className={`rounded-control border px-2 py-2 text-sm hover:bg-surface-muted ${
                choice === "again" ? "border-danger text-danger" : "border-border"
              }`}
            >
              {label}
              {/* Show when the card would come back, so the algorithm isn't a mystery */}
              <span className="block text-xs text-text-muted">
                {formatInterval(intervals[choice])} · {key}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowAnswer(true)}
          className="mt-4 w-full rounded-control bg-accent px-4 py-3 text-sm font-medium text-white hover:opacity-90"
        >
          Show answer <span className="opacity-75">(Space)</span>
        </button>
      )}
    </div>
  );
}
