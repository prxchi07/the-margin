"use client";

import { useState } from "react";
import Link from "next/link";
import { useShares } from "@/hooks/useShares";
import { useSubjects, useTimetable } from "@/hooks/useStudyData";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useToday } from "@/hooks/useToday";
import type { Share } from "@/lib/share";
import { importDeck, importTimetable, normaliseCode } from "@/lib/share";
import { DAY_NAMES } from "@/lib/timetable";
import { cardClasses, inputClasses, primaryButton } from "@/components/ui/styles";

// Type a classmate's code → see what it is → add your own copy.
export default function ImportShare() {
  const { loadShare } = useShares();
  const { subjects, addSubject } = useSubjects();
  const { addSlot } = useTimetable();
  const { addDeck, addCard } = useFlashcards();
  const today = useToday();
  const [codeText, setCodeText] = useState("");
  const [share, setShare] = useState<Share | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ text: string; href: string } | null>(null);

  async function look(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setDone(null);
    const code = normaliseCode(codeText);
    if (code === null) return setError("A code has 8 letters and numbers, like ABCD 2345.");
    try {
      const found = await loadShare(code);
      if (!found) setError("No share with that code. Check it with your classmate.");
      setShare(found);
    } catch {
      setError("Couldn't look that code up. Check your connection.");
    }
  }

  function add() {
    if (!share || today === null) return;
    if (share.type === "deck") {
      const { deck, cards } = importDeck(share.payload, today);
      addDeck(deck);
      cards.forEach((card) => addCard(card));
      setDone({ text: `Added the deck "${deck.name}" with ${cards.length} cards.`, href: `/flashcards/${deck.id}` });
    } else {
      const { newSubjects, slots } = importTimetable(share.payload, subjects);
      newSubjects.forEach((subject) => addSubject(subject));
      slots.forEach((slot) => addSlot(slot));
      setDone({ text: `Added ${slots.length} classes${newSubjects.length ? ` and ${newSubjects.length} new subjects` : ""} to your timetable.`, href: "/attendance" });
    }
    setShare(null);
    setCodeText("");
  }

  return (
    <div className="max-w-xl">
      <form onSubmit={look} className={`${cardClasses} flex gap-2`}>
        <input value={codeText} onChange={(e) => setCodeText(e.target.value)} placeholder="ABCD 2345" aria-label="Share code" className={`${inputClasses} font-display text-2xl tracking-widest uppercase`} />
        <button type="submit" className={primaryButton}>
          Look up
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {share && (
        <div className={`${cardClasses} mt-4`}>
          <p className="kicker">{share.type === "deck" ? "Flashcard deck" : "Timetable"} from {share.ownerName}</p>
          <p className="font-display text-3xl">{share.title}</p>
          {share.type === "deck" ? (
            <p className="text-sm text-text-muted">{share.payload.cards.length} cards. You get your own copy with a fresh review schedule.</p>
          ) : (
            <>
              <p className="text-sm text-text-muted">
                {share.payload.slots.length} classes across {share.payload.subjects.length} subjects. Subjects you already have (same code or name) are reused.
              </p>
              <ul className="mt-2 text-sm">
                {share.payload.slots.slice(0, 8).map((slot, i) => (
                  <li key={i} className="border-b border-rule py-1">
                    {DAY_NAMES[slot.day].slice(0, 3)} {slot.start}–{slot.end} · {share.payload.subjects.find((s) => s.key === slot.subjectKey)?.name}
                  </li>
                ))}
                {share.payload.slots.length > 8 && <li className="py-1 text-text-muted">…and {share.payload.slots.length - 8} more</li>}
              </ul>
            </>
          )}
          <button type="button" onClick={add} className={`${primaryButton} mt-3`}>
            Add to my account
          </button>
        </div>
      )}

      {done && (
        <p className="mt-4 font-hand text-2xl text-success">
          {done.text}{" "}
          <Link href={done.href} className="text-accent underline">
            open it →
          </Link>
        </p>
      )}
    </div>
  );
}
