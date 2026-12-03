"use client";

import { useEffect } from "react";
import { RotateCcw, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useToday } from "@/hooks/useToday";
import { purgeExpired, restoreFromTrash, setUndoNote, useUndoNote } from "@/lib/trashStore";

const SHOWN_MS = 10_000;

/** "Deleted … · Undo", after anything is deleted. Also empties expired trash once a day. */
export default function UndoToast() {
  const { user } = useAuth();
  const today = useToday();
  const note = useUndoNote();
  const [purged, setPurged] = useLocalStorage("studyhub.trashPurged", "");
  const uid = user?.uid ?? null;

  useEffect(() => {
    if (note === null) return;
    const id = window.setTimeout(() => setUndoNote(null), SHOWN_MS);
    return () => window.clearTimeout(id);
  }, [note]);

  useEffect(() => {
    if (uid === null || today === null || purged === `${uid}:${today}`) return;
    const id = window.setTimeout(() => {
      purgeExpired(uid).then(() => setPurged(`${uid}:${today}`)).catch((error) => console.warn("Trash not emptied:", error));
    }, 8_000); // not while the page is still loading
    return () => window.clearTimeout(id);
  }, [uid, today, purged, setPurged]);

  if (note === null || note.uid !== uid) return null; // never show one account's deletes to another
  return (
    <div role="status" className="fixed bottom-24 left-4 z-30 flex max-w-[80vw] items-center gap-3 rounded-card border border-ink bg-surface px-4 py-2 text-sm shadow-lg md:bottom-5 md:left-56">
      <span className="min-w-0 truncate">Deleted “{note.title}”</span>
      <button
        type="button"
        onClick={() => {
          const { uid: owner, parts } = note;
          setUndoNote(null);
          restoreFromTrash(owner, parts).catch((error) => {
            console.error("Undo failed:", error);
            alert("Couldn't undo just now. It's safe in the Trash (under your name).");
          });
        }}
        className="flex shrink-0 items-center gap-1 font-medium text-accent hover:underline"
      >
        <RotateCcw size={14} aria-hidden="true" /> Undo
      </button>
      <button type="button" onClick={() => setUndoNote(null)} aria-label="Dismiss" className="text-text-muted"><X size={14} aria-hidden="true" /></button>
    </div>
  );
}
