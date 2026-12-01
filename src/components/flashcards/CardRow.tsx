"use client";

import { useState } from "react";
import type { Card } from "@/lib/flashcards";
import { isDue, isNew } from "@/lib/flashcards";
import { formatDueLabel } from "@/lib/dates";
import CardForm from "./CardForm";

type CardRowProps = {
  card: Card;
  today: string;
  onUpdate: (card: Card) => void;
  onDelete: (cardId: string) => void;
};

export default function CardRow({ card, today, onUpdate, onDelete }: CardRowProps) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="border-b border-border py-3 last:border-b-0">
        <CardForm
          initialFront={card.front}
          initialBack={card.back}
          submitLabel="Save"
          // Editing the text keeps the card's review history (ease, interval, due date)
          onSubmit={(front, back) => {
            onUpdate({ ...card, front: front.trim(), back: back.trim() });
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  const status = isNew(card) ? "New" : isDue(card, today) ? "Due" : `Next: ${formatDueLabel(card.dueDate, today)}`;

  return (
    <li className="flex items-start gap-3 border-b border-border py-3 text-sm last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="whitespace-pre-line">{card.front}</p>
        <p className="mt-1 whitespace-pre-line text-text-muted">{card.back}</p>
      </div>
      <span className="shrink-0 text-xs text-text-muted">{status}</span>
      <button type="button" onClick={() => setEditing(true)} className="text-xs text-text-muted hover:text-text">
        Edit
      </button>
      <button
        type="button"
        onClick={() => {
          if (window.confirm("Delete this card?")) onDelete(card.id);
        }}
        className="text-xs text-text-muted hover:text-danger"
      >
        Delete
      </button>
    </li>
  );
}
