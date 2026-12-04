"use client";

import VoiceTextarea from "@/components/ui/VoiceTextarea";
import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import { useLogbook, useSubjects } from "@/hooks/useStudyData";
import { useToday } from "@/hooks/useToday";
import { useLook } from "@/hooks/useLook";
import type { LogEntry } from "@/lib/blocks";
import { parseOptionalNumber, totalHours } from "@/lib/blocks";
import { formatDueLabel } from "@/lib/dates";
import SubjectSelect, { subjectName } from "@/components/ui/SubjectSelect";
import { cardClasses, chipClasses, inputClasses, primaryButton } from "@/components/ui/styles";

// Logbook: dated entries such as clinical postings or lab sessions, with hours.
export default function LogbookView() {
  const { entries, loading, addEntry, deleteEntry } = useLogbook();
  const { allSubjects: subjects } = useSubjects(); // every semester\'s, so older things keep their subject
  const today = useToday();
  const { field } = useLook();

  const [kind, setKind] = useState("");
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [hours, setHours] = useState("");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [error, setError] = useState("");

  if (today === null || loading) return <p className="text-sm text-text-muted">Loading logbook…</p>;

  const kinds = [...new Set([...field.logKinds, ...entries.map((entry) => entry.kind)])];

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (today === null) return;
    if (title.trim() === "") {
      setError("What was it? e.g. \"Medicine ward\" or \"Experiment 4\".");
      return;
    }
    const hoursNumber = parseOptionalNumber(hours, 0, 24);
    if (hoursNumber === undefined) {
      setError("Hours should be a number from 0 to 24.");
      return;
    }
    const entry: LogEntry = {
      id: crypto.randomUUID(),
      kind: kind.trim() || kinds[0],
      date: date || today,
      title: title.trim(),
      hours: hoursNumber,
      subjectId,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    addEntry(entry);
    setTitle("");
    setHours("");
    setNotes("");
    setError("");
  }

  const shown = entries
    .filter((entry) => filter === null || entry.kind === filter)
    .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));

  return (
    <>
      <form onSubmit={handleAdd} className={`${cardClasses} mb-4`}>
        <p className="kicker mb-3 border-b border-ink pb-1">New entry</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          <input value={kind} onChange={(e) => setKind(e.target.value)} list="log-kinds" placeholder={kinds[0]} aria-label="Kind" className={`${inputClasses} col-span-2`} />
          <datalist id="log-kinds">
            {kinds.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          <input value={title} onChange={(e) => { setTitle(e.target.value); setError(""); }} placeholder="What / where" aria-label="Title" className={`${inputClasses} col-span-2`} />
          <input type="date" value={date || today} max={today} onChange={(e) => setDate(e.target.value)} aria-label="Date" className={inputClasses} />
          <input value={hours} onChange={(e) => { setHours(e.target.value); setError(""); }} inputMode="decimal" placeholder="Hours" aria-label="Hours" className={inputClasses} />
          <div className="col-span-2">
            <SubjectSelect subjects={subjects} value={subjectId} onChange={setSubjectId} />
          </div>
          <VoiceTextarea value={notes} onText={setNotes} placeholder="What you did, saw or learned" aria-label="Notes" rows={2} wrapperClassName="col-span-2 sm:col-span-4" className={inputClasses} />
        </div>
        <button type="submit" className={`${primaryButton} mt-2`}>
          Add entry
        </button>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </form>

      <div className="mb-3 flex flex-wrap items-center gap-1">
        <button type="button" onClick={() => setFilter(null)} className={chipClasses(filter === null)}>
          All {entries.length}
        </button>
        {kinds.map((k) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={chipClasses(filter === k)}>
            {k} {entries.filter((e) => e.kind === k).length}
          </button>
        ))}
        <span className="ml-auto text-sm text-text-muted">{totalHours(shown)} hours</span>
      </div>

      {shown.length === 0 ? (
        <div className={cardClasses}>
          <EmptyState first={entries.length === 0}>{entries.length === 0 ? "Log your first entry above." : "No entries of this kind."}</EmptyState>
        </div>
      ) : (
        <ul className="rounded-card border border-border bg-surface">
          {shown.map((entry) => (
            <li key={entry.id} className="border-b border-border px-4 py-3 text-sm last:border-b-0">
              <div className="flex items-baseline gap-3">
                <span className="w-20 shrink-0 text-xs text-text-muted">{formatDueLabel(entry.date, today)}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-display text-lg">{entry.title}</span>
                  <span className="text-text-muted">
                    {" · "}
                    {[entry.kind, entry.hours !== null ? `${entry.hours} h` : "", subjectName(subjects, entry.subjectId)].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    deleteEntry(entry.id);
                  }}
                  className="text-xs text-text-muted hover:text-danger"
                >
                  Remove
                </button>
              </div>
              {entry.notes && <p className="mt-1 whitespace-pre-line pl-23 text-text-muted">{entry.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
