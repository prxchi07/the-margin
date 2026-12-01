"use client";

import { useState } from "react";
import { doc, writeBatch, type DocumentReference } from "firebase/firestore";
import { getDb } from "@/lib/firebase";
import { useAuth } from "./AuthProvider";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { Task } from "@/lib/tasks";
import type { FocusSession, TimerSettings } from "@/lib/timer";
import type { Card, Deck } from "@/lib/flashcards";

/*
  One-time move of Phase 1 data (saved only in this browser) into your
  Firestore account. Shown as a banner on any page until you import or
  skip it. The browser copy is left in place as a backup.
*/

const NO_TASKS: Task[] = [];
const NO_SESSIONS: FocusSession[] = [];
const NO_DECKS: Deck[] = [];
const NO_CARDS: Card[] = [];
const NO_SETTINGS: TimerSettings | null = null;
const BATCH_LIMIT = 400; // Firestore allows 500 writes per batch

export default function ImportLocalData() {
  const { user } = useAuth();
  const [tasks] = useLocalStorage<Task[]>("studyhub.tasks", NO_TASKS);
  const [sessions] = useLocalStorage<FocusSession[]>("studyhub.focusSessions", NO_SESSIONS);
  const [decks] = useLocalStorage<Deck[]>("studyhub.decks", NO_DECKS);
  const [cards] = useLocalStorage<Card[]>("studyhub.cards", NO_CARDS);
  const [timerSettings] = useLocalStorage<TimerSettings | null>("studyhub.timerSettings", NO_SETTINGS);
  // Remember per account (and per browser) that this was handled
  const [handled, setHandled] = useLocalStorage<boolean>(`studyhub.importHandled.${user?.uid ?? "none"}`, false);
  const [status, setStatus] = useState<"idle" | "importing" | "error">("idle");

  const total = tasks.length + sessions.length + decks.length + cards.length;
  if (!user || handled || total === 0) return null;

  async function handleImport() {
    if (!user) return;
    setStatus("importing");
    try {
      const db = getDb();
      // Build a list of [where, what] pairs, then write them in batches
      const writes: [DocumentReference, object][] = [
        ...tasks.map((t): [DocumentReference, object] => [doc(db, "users", user.uid, "tasks", t.id), t]),
        ...sessions.map((s): [DocumentReference, object] => [doc(db, "users", user.uid, "focusSessions", s.id), s]),
        ...decks.map((d): [DocumentReference, object] => [doc(db, "users", user.uid, "decks", d.id), d]),
        ...cards.map((c): [DocumentReference, object] => [doc(db, "users", user.uid, "cards", c.id), c]),
      ];
      if (timerSettings) writes.push([doc(db, "users", user.uid, "settings", "timer"), timerSettings]);

      for (let start = 0; start < writes.length; start += BATCH_LIMIT) {
        const batch = writeBatch(db);
        writes.slice(start, start + BATCH_LIMIT).forEach(([ref, data]) => batch.set(ref, data));
        await batch.commit();
      }
      setHandled(true);
    } catch (error) {
      console.error("Import failed:", error);
      setStatus("error");
    }
  }

  const parts = [
    tasks.length > 0 && `${tasks.length} tasks`,
    sessions.length > 0 && `${sessions.length} focus sessions`,
    decks.length > 0 && `${decks.length} decks`,
    cards.length > 0 && `${cards.length} flashcards`,
  ].filter(Boolean); // drop the "false" entries for empty lists

  return (
    <div className="mb-6 rounded-card border border-accent bg-accent-soft p-4 text-sm">
      <p className="font-medium text-text">Bring your data into your account?</p>
      <p className="mt-1 text-text-muted">
        This browser has {parts.join(", ")} saved from before you signed in. Import them so they sync across your devices.
      </p>
      {status === "error" && <p className="mt-2 text-danger">Import didn&apos;t finish. Check your connection and try again.</p>}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={handleImport}
          disabled={status === "importing"}
          className="rounded-control bg-accent px-4 py-1.5 font-medium text-on-accent hover:opacity-90 disabled:opacity-60"
        >
          {status === "importing" ? "Importing…" : "Import"}
        </button>
        <button type="button" onClick={() => setHandled(true)} className="rounded-control px-3 py-1.5 text-text-muted hover:text-text">
          Don&apos;t import
        </button>
      </div>
    </div>
  );
}
