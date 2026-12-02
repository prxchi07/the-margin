"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { clearImportJob, startImport, useImportJob } from "@/lib/importJobs";
import ImportProgress from "@/components/imports/ImportProgress";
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
  const [edited, setEdited] = useState<Row[] | null>(null); // your edits to the AI's rows
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  // The upload lives in an app-wide store, so it survives switching pages
  const job = useImportJob("timetable");
  const jobSlots = job?.status === "done" ? ((job.result as { slots?: ExtractedSlot[] }).slots ?? []) : null;
  const rows: Row[] | null =
    edited ?? (jobSlots && jobSlots.length > 0 ? jobSlots.map((slot) => ({ ...slot, target: matchSubject(subjects, slot) })) : null);
  const busy = job?.status === "running";
  const jobError =
    job?.status === "error" ? job.error : jobSlots && jobSlots.length === 0 ? "No classes found. Try a clearer photo of the timetable." : "";

  function upload(file: File | undefined) {
    if (!file || !user) return;
    if (!looksImportable(file)) return setError(`Upload ${IMPORT_TYPES_TEXT}.`);
    if (file.size > IMPORT_MAX_BYTES) return setError("That file is too big (10 MB max).");
    setError("");
    setMessage("");
    clearImportJob("timetable");
    void startImport("timetable", file, user); // keeps going even if you leave this page
  }

  function change(index: number, changes: Partial<Row>) {
    if (!rows) return;
    setEdited(rows.map((row, i) => (i === index ? { ...row, ...changes } : row)));
  }

  function startOver() {
    setEdited(null);
    clearImportJob("timetable");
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
    startOver();
  }

  // A running or finished import keeps the panel open, even after switching pages
  if (!open && !job) {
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
        <button type="button" onClick={() => { setOpen(false); startOver(); }} className="text-xs text-text-muted hover:text-text">
          Close
        </button>
      </div>

      {busy && job ? (
        <ImportProgress job={job} what="timetable" />
      ) : rows === null ? (
        <>
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-control border border-dashed border-border px-4 py-6 text-center text-sm hover:bg-surface-muted">
            <span className="font-medium">Choose a photo, PDF or Word file of your timetable</span>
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
            <button type="button" onClick={startOver} className={secondaryButton}>
              Start over
            </button>
          </div>
        </>
      )}
      {(error || jobError) && <p className="mt-2 text-sm text-danger">{error || jobError}</p>}
    </div>
  );
}
