"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiHeaders } from "@/lib/firebase";
import type { Subject } from "@/lib/subjects";
import { createSubject, sortSubjects } from "@/lib/subjects";
import type { TimetableSlot } from "@/lib/timetable";
import { DAY_NAMES, createSlot } from "@/lib/timetable";
import type { ExtractedSlot } from "@/lib/timetableImport";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES, IMPORT_TYPES_TEXT, looksImportable } from "@/lib/syllabusImport";
import { cardClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

type TimetableImportProps = {
  subjects: Subject[];
  addSubject: (subject: Subject) => void;
  addSlot: (slot: TimetableSlot) => void;
};

const NEW = "__new__"; // dropdown value meaning "create a subject with this name"
const SKIP = ""; // dropdown value meaning "don't import this row"

type Row = ExtractedSlot & { target: string }; // target = a subject id, NEW or SKIP

/** The subject this row most likely belongs to: same code first, then same name. */
function matchSubject(subjects: Subject[], slot: ExtractedSlot): string {
  const code = slot.code.toLowerCase();
  const name = slot.subject.toLowerCase();
  const match =
    subjects.find((s) => code !== "" && s.code.toLowerCase() === code) ??
    subjects.find((s) => s.name.toLowerCase() === name) ??
    subjects.find((s) => name.includes(s.name.toLowerCase()) || s.name.toLowerCase().includes(name));
  return match?.id ?? NEW;
}

/*
  Timetable from a photo: upload → the AI reads it → you check every class →
  only then are subjects and timetable slots created.
*/
export default function TimetableImport({ subjects, addSubject, addSlot }: TimetableImportProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function upload(file: File | undefined) {
    if (!file || !user) return;
    if (!looksImportable(file)) return setError(`Upload ${IMPORT_TYPES_TEXT}.`);
    if (file.size > IMPORT_MAX_BYTES) return setError("That file is too big (10 MB max).");
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/import-timetable", { method: "POST", headers: await apiHeaders(user, false), body });
      const data = (await response.json()) as { slots?: ExtractedSlot[]; error?: string };
      if (!response.ok || !data.slots) throw new Error(data.error ?? "Import failed. Try again.");
      if (data.slots.length === 0) throw new Error("No classes found. Try a clearer photo of the timetable.");
      setRows(data.slots.map((slot) => ({ ...slot, target: matchSubject(subjects, slot) })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function change(index: number, changes: Partial<Row>) {
    setRows((current) => current?.map((row, i) => (i === index ? { ...row, ...changes } : row)) ?? null);
  }

  function save() {
    if (!rows) return;
    const chosen = rows.filter((row) => row.target !== SKIP);
    // Create each new subject once, even if it appears in several rows
    const created = new Map<string, string>(); // lower-case name → new subject id
    for (const row of chosen) {
      let subjectId = row.target;
      if (row.target === NEW) {
        const key = row.subject.toLowerCase();
        if (!created.has(key)) {
          const subject = createSubject({ name: row.subject, code: row.code, faculty: "", credits: null, minAttendance: null });
          addSubject(subject);
          created.set(key, subject.id);
        }
        subjectId = created.get(key) ?? "";
      }
      addSlot(createSlot({ subjectId, day: row.day, start: row.start, end: row.end, type: row.type, room: row.room }));
    }
    setMessage(`Added ${chosen.length} ${chosen.length === 1 ? "class" : "classes"}${created.size > 0 ? ` and ${created.size} new ${created.size === 1 ? "subject" : "subjects"}` : ""}.`);
    setRows(null);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${secondaryButton} mb-3 w-full border-dashed`}>
        Import timetable from a photo, PDF or Word file
      </button>
    );
  }

  return (
    <div className={`${cardClasses} mb-4 border-accent`}>
      <div className="mb-2 flex items-baseline justify-between">
        <p className="kicker">Import timetable with AI</p>
        <button type="button" onClick={() => { setOpen(false); setRows(null); }} className="text-xs text-text-muted hover:text-text">
          Close
        </button>
      </div>

      {rows === null ? (
        <>
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-control border border-dashed border-border px-4 py-6 text-center text-sm hover:bg-surface-muted">
            <span className="font-medium">{busy ? "Reading your timetable…" : "Choose a photo, PDF or Word file of your timetable"}</span>
            <span className="text-xs text-text-muted">You&apos;ll check every class before anything is saved</span>
            <input type="file" accept={IMPORT_ACCEPT} disabled={busy} onChange={(e) => upload(e.target.files?.[0])} className="sr-only" />
          </label>
          {message && <p className="mt-2 text-sm text-success">{message}</p>}
        </>
      ) : (
        <>
          <p className="mb-2 text-sm text-text-muted">Found {rows.length} classes. Check days and times; pick the subject, or skip a row.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="kicker text-left">
                  <th className="font-normal">Day</th>
                  <th className="font-normal">From</th>
                  <th className="font-normal">To</th>
                  <th className="font-normal">As printed</th>
                  <th className="font-normal">Save as</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index} className={`border-t border-rule ${row.target === SKIP ? "opacity-50" : ""}`}>
                    <td className="py-1 pr-2">
                      <select value={row.day} onChange={(e) => change(index, { day: Number(e.target.value) })} aria-label="Day" className={`${inputClasses} py-1`}>
                        {DAY_NAMES.map((name, day) => (
                          <option key={name} value={day}>{name.slice(0, 3)}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-1 pr-2">
                      <input type="time" value={row.start} onChange={(e) => change(index, { start: e.target.value })} aria-label="Starts" className={`${inputClasses} py-1`} />
                    </td>
                    <td className="py-1 pr-2">
                      <input type="time" value={row.end} onChange={(e) => change(index, { end: e.target.value })} aria-label="Ends" className={`${inputClasses} py-1`} />
                    </td>
                    <td className="py-1 pr-2 text-xs text-text-muted">
                      {row.subject}
                      {row.code && ` (${row.code})`} · {row.type}
                      {row.room && ` · ${row.room}`}
                    </td>
                    <td className="py-1">
                      <select value={row.target} onChange={(e) => change(index, { target: e.target.value })} aria-label={`Subject for ${row.subject}`} className={`${inputClasses} py-1`}>
                        <option value={NEW}>New subject: {row.subject}</option>
                        {sortSubjects(subjects).map((subject) => (
                          <option key={subject.id} value={subject.id}>{subject.name}</option>
                        ))}
                        <option value={SKIP}>Skip this row</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={save} className={primaryButton}>
              Add {rows.filter((row) => row.target !== SKIP).length} classes
            </button>
            <button type="button" onClick={() => setRows(null)} className={secondaryButton}>
              Start over
            </button>
          </div>
        </>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
