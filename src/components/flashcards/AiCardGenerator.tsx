"use client";

import { pageText } from "@/lib/pages";
import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useNotes, usePages, useSubjects } from "@/hooks/useStudyData";
import { callAi } from "@/lib/aiClient";
import type { DraftCard } from "@/lib/aiFlashcards";
import { AI_CARDS_MAX, AI_CARDS_MIN, AI_SOURCE_MAX_CHARS } from "@/lib/aiFlashcards";
import { noteText } from "@/lib/blocks";
import { unitText } from "@/lib/studyContext";
import { sortSubjects } from "@/lib/subjects";
import { cardClasses, chipClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

type Source = "unit" | "note" | "text";
type Review = DraftCard & { include: boolean };

type AiCardGeneratorProps = {
  onAdd: (cards: DraftCard[]) => void;
};

/*
  "Make cards with AI": pick what to learn from → the AI drafts cards →
  you tick/edit them → only the ticked ones are added to this deck.
*/
export default function AiCardGenerator({ onAdd }: AiCardGeneratorProps) {
  const { user } = useAuth();
  const { subjects } = useSubjects();
  const { notes: onlyNotes } = useNotes();
  const { pages } = usePages();
  // Notes and pages in one list: both are just a title and some text here
  const notes = [
    ...onlyNotes.map((note) => ({ id: note.id, title: note.title, text: noteText(note) })),
    ...pages.map((page) => ({ id: page.id, title: page.title, text: pageText(page) })),
  ];

  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<Source>("unit");
  const [unitKey, setUnitKey] = useState(""); // "subjectId|unitId"
  const [noteId, setNoteId] = useState("");
  const [text, setText] = useState("");
  const [count, setCount] = useState(8);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Review[] | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Every unit of every subject, as dropdown options
  const unitOptions = sortSubjects(subjects).flatMap((subject) =>
    subject.syllabus.units.map((unit) => ({ key: `${subject.id}|${unit.id}`, label: `${subject.name} · ${unit.title}` })),
  );

  /** The study material for the chosen source, as plain text. */
  function sourceText(): string {
    if (source === "unit") {
      const [subjectId, unitId] = (unitKey || unitOptions[0]?.key || "|").split("|");
      const subject = subjects.find((s) => s.id === subjectId);
      return subject ? unitText(subject, unitId) : "";
    }
    if (source === "note") {
      const note = notes.find((n) => n.id === (noteId || notes[0]?.id));
      return note?.text ?? "";
    }
    return text;
  }

  async function generate() {
    if (!user) return;
    const material = sourceText().trim();
    if (material.length < 20) {
      setError("There isn't enough material there yet. Pick something with more content, or paste some text.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await callAi<{ cards: DraftCard[] }>(user, "/api/ai/flashcards", { text: material.slice(0, AI_SOURCE_MAX_CHARS), count });
      if (result.cards.length === 0) setError("The AI couldn't make cards from that. Try more detailed material.");
      else setDrafts(result.cards.map((card) => ({ ...card, include: true })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function updateDraft(index: number, changes: Partial<Review>) {
    setDrafts((current) => current?.map((draft, i) => (i === index ? { ...draft, ...changes } : draft)) ?? null);
  }

  function addChosen() {
    const chosen = (drafts ?? []).filter((d) => d.include && d.front.trim() !== "" && d.back.trim() !== "");
    onAdd(chosen.map((d) => ({ front: d.front, back: d.back })));
    setMessage(`Added ${chosen.length} ${chosen.length === 1 ? "card" : "cards"}.`);
    setDrafts(null);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${secondaryButton} mb-6 w-full border-dashed`}>
        Make cards with AI (from a syllabus unit, a note or pasted text)
      </button>
    );
  }

  const chosenCount = drafts?.filter((d) => d.include).length ?? 0;

  return (
    <div className={`${cardClasses} mb-6 border-accent`}>
      <div data-no-reload={drafts !== null || busy ? "" : undefined} className="mb-3 flex items-baseline justify-between">
        <p className="kicker">Make cards with AI</p>
        <button type="button" onClick={() => { setOpen(false); setDrafts(null); }} className="text-xs text-text-muted hover:text-text">
          Close
        </button>
      </div>

      {drafts === null ? (
        <>
          <div className="mb-2 flex gap-1">
            <button type="button" onClick={() => setSource("unit")} className={chipClasses(source === "unit")}>Syllabus unit</button>
            <button type="button" onClick={() => setSource("note")} className={chipClasses(source === "note")}>A note</button>
            <button type="button" onClick={() => setSource("text")} className={chipClasses(source === "text")}>Paste text</button>
          </div>

          {source === "unit" &&
            (unitOptions.length === 0 ? (
              <p className="text-sm text-text-muted">No syllabus units yet. Add them on the Subjects page.</p>
            ) : (
              <select value={unitKey || unitOptions[0].key} onChange={(e) => setUnitKey(e.target.value)} aria-label="Syllabus unit" className={inputClasses}>
                {unitOptions.map((option) => (
                  <option key={option.key} value={option.key}>{option.label}</option>
                ))}
              </select>
            ))}
          {source === "note" &&
            (notes.length === 0 ? (
              <p className="text-sm text-text-muted">No notes or pages yet.</p>
            ) : (
              <select value={noteId || notes[0].id} onChange={(e) => setNoteId(e.target.value)} aria-label="Note or page" className={inputClasses}>
                {notes.map((note) => (
                  <option key={note.id} value={note.id}>{note.title || "Untitled"}</option>
                ))}
              </select>
            ))}
          {source === "text" && (
            <VoiceTextarea value={text} onText={setText} rows={6} maxLength={AI_SOURCE_MAX_CHARS} placeholder="Paste lecture notes, a textbook paragraph…" aria-label="Study material" className={inputClasses} />
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-2 text-text-muted">
              Cards
              <input type="number" min={AI_CARDS_MIN} max={AI_CARDS_MAX} value={count} onChange={(e) => setCount(Number(e.target.value))} className={`${inputClasses} w-20`} />
            </label>
            <button type="button" onClick={generate} disabled={busy} className={primaryButton}>
              {busy ? "Making cards…" : "Generate"}
            </button>
          </div>
          <p className="mt-2 text-xs text-text-muted">The material is sent to the AI provider to write the cards. You&apos;ll review them first.</p>
        </>
      ) : (
        <>
          <p className="mb-2 text-sm text-text-muted">Untick or edit anything wrong, then add the rest.</p>
          <ul className="flex flex-col gap-2">
            {drafts.map((draft, index) => (
              <li key={index} className={`flex gap-2 rounded-control border border-border p-2 ${draft.include ? "" : "opacity-60"}`}>
                <input type="checkbox" checked={draft.include} onChange={() => updateDraft(index, { include: !draft.include })} aria-label={`Include card ${index + 1}`} className="mt-2 h-4 w-4 accent-accent" />
                <div className="grid flex-1 grid-cols-1 gap-1 sm:grid-cols-2">
                  <textarea value={draft.front} onChange={(e) => updateDraft(index, { front: e.target.value })} rows={2} aria-label={`Front of card ${index + 1}`} className={inputClasses} />
                  <textarea value={draft.back} onChange={(e) => updateDraft(index, { back: e.target.value })} rows={2} aria-label={`Back of card ${index + 1}`} className={inputClasses} />
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={addChosen} disabled={chosenCount === 0} className={primaryButton}>
              Add {chosenCount} {chosenCount === 1 ? "card" : "cards"}
            </button>
            <button type="button" onClick={() => setDrafts(null)} className={secondaryButton}>
              Back
            </button>
          </div>
        </>
      )}
      {message && <p className="mt-2 text-sm text-success">{message}</p>}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
