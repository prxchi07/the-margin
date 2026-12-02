"use client";

import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { useState } from "react";

type CardFormProps = {
  initialFront?: string;
  initialBack?: string;
  submitLabel: string;
  onSubmit: (front: string, back: string) => void;
  onCancel?: () => void; // only shown when editing
};

const fieldClasses =
  "w-full rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

// Used both to add a new card and to edit an existing one.
export default function CardForm({ initialFront = "", initialBack = "", submitLabel, onSubmit, onCancel }: CardFormProps) {
  const [front, setFront] = useState(initialFront);
  const [back, setBack] = useState(initialBack);
  const [error, setError] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (front.trim() === "" || back.trim() === "") {
      setError("Fill in both the question and the answer.");
      return;
    }
    onSubmit(front, back);
    if (!onCancel) {
      // Adding (not editing): clear the form for the next card
      setFront("");
      setBack("");
    }
    setError("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <VoiceTextarea
        value={front}
        onText={(text) => {
          setFront(text);
          setError("");
        }}
        placeholder="Question, e.g. What is the difference between 2NF and 3NF?"
        aria-label="Question"
        rows={2}
        className={fieldClasses}
      />
      <VoiceTextarea
        value={back}
        onText={(text) => {
          setBack(text);
          setError("");
        }}
        placeholder="Answer"
        aria-label="Answer"
        rows={3}
        className={fieldClasses}
      />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90">
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-control px-3 py-2 text-sm text-text-muted hover:text-text">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
