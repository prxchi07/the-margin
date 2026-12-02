"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { clearImportJob, startImport, useImportJob } from "@/lib/importJobs";
import ImportProgress from "@/components/imports/ImportProgress";
import type { Subject } from "@/lib/subjects";
import { createSubject } from "@/lib/subjects";
import type { ExtractedSubject } from "@/lib/syllabusImport";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES, IMPORT_TYPES_TEXT, linesToTopics, looksImportable, unitsToSyllabus } from "@/lib/syllabusImport";

/*
  AI import: upload a syllabus PDF, Word file or photo → the server asks the AI →
  you REVIEW and edit the draft → only then is anything saved.
  The manual "Add a subject" form next to it still works as before.
*/

type SyllabusImportProps = {
  subjects: Subject[];
  addSubject: (subject: Subject) => void;
  updateSubject: (id: string, changes: Partial<Subject>) => void;
};

// One subject in the review screen. Everything is editable text until saved.
type Draft = {
  include: boolean;
  mergeIntoId: string | null; // null = create a new subject; an id = add the units to that existing subject
  name: string;
  code: string;
  credits: string;
  units: { title: string; topicsText: string }[]; // topics edited as one per line
};

type Stage = "idle" | "reading" | "review" | "saved";

const inputClasses =
  "w-full rounded-control border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent";

/** Find an existing subject with the same code (or, failing that, the same name). */
function findMatch(subjects: Subject[], extracted: ExtractedSubject): Subject | null {
  const code = extracted.code.toLowerCase();
  const name = extracted.name.toLowerCase();
  return (
    subjects.find((s) => code !== "" && s.code.toLowerCase() === code) ??
    subjects.find((s) => s.name.toLowerCase() === name) ??
    null
  );
}

export default function SyllabusImport({ subjects, addSubject, updateSubject }: SyllabusImportProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [edited, setEdited] = useState<Draft[] | null>(null); // your edits to the AI's draft
  const [error, setError] = useState("");
  const [savedCount, setSavedCount] = useState<number | null>(null);
  // The upload itself lives in an app-wide store, so it survives switching pages
  const job = useImportJob("syllabus");
  const jobSubjects = job?.status === "done" ? ((job.result as { subjects?: ExtractedSubject[] }).subjects ?? []) : null;

  // The drafts: your edits if you've made any, otherwise built from the finished job
  const drafts: Draft[] | null =
    edited ??
    (jobSubjects && jobSubjects.length > 0
      ? jobSubjects.map((extracted) => ({
          include: true,
          mergeIntoId: findMatch(subjects, extracted)?.id ?? null,
          name: extracted.name,
          code: extracted.code,
          credits: extracted.credits === null ? "" : String(extracted.credits),
          units: extracted.units.map((unit) => ({ title: unit.title, topicsText: unit.topics.join("\n") })),
        }))
      : null);

  // Which screen to show, worked out from the job and your edits
  const stage: Stage = savedCount !== null ? "saved" : drafts ? "review" : job?.status === "running" ? "reading" : "idle";
  const jobError =
    job?.status === "error" ? job.error : jobSubjects && jobSubjects.length === 0 ? "No subjects found in that file. Try a clearer PDF, Word file or photo." : "";

  function handleFile(file: File | undefined) {
    if (!file || !user) return;
    setError("");
    setSavedCount(null);
    // Check here too, so the user gets an instant answer (the server checks again)
    if (!looksImportable(file)) {
      setError(`Upload ${IMPORT_TYPES_TEXT}.`);
      return;
    }
    if (file.size > IMPORT_MAX_BYTES) {
      setError("That file is too big (10 MB max).");
      return;
    }
    clearImportJob("syllabus");
    void startImport("syllabus", file, user); // keeps going even if you leave this page
  }

  // Change one draft (by position) without touching the others
  function updateDraft(index: number, changes: Partial<Draft>) {
    if (!drafts) return;
    setEdited(drafts.map((draft, i) => (i === index ? { ...draft, ...changes } : draft)));
  }

  function updateUnit(draftIndex: number, unitIndex: number, changes: Partial<Draft["units"][number]>) {
    if (!drafts) return;
    const draft = drafts[draftIndex];
    updateDraft(draftIndex, { units: draft.units.map((unit, i) => (i === unitIndex ? { ...unit, ...changes } : unit)) });
  }

  function handleSave() {
    if (!drafts) return;
    const chosen = drafts.filter((draft) => draft.include);
    // Check everything first, so we never save half of the list
    for (const draft of chosen) {
      if (draft.mergeIntoId === null && draft.name.trim() === "") {
        setError("Every new subject needs a name.");
        return;
      }
      const credits = draft.credits.trim() === "" ? null : Number(draft.credits);
      if (credits !== null && (Number.isNaN(credits) || credits < 0 || credits > 20)) {
        setError(`Check the credits for "${draft.name}".`);
        return;
      }
    }

    for (const draft of chosen) {
      const units = draft.units
        .map((unit) => ({ title: unit.title.trim(), topics: linesToTopics(unit.topicsText) }))
        .filter((unit) => unit.title !== "" || unit.topics.length > 0);
      const syllabus = unitsToSyllabus(units);

      const existing = subjects.find((s) => s.id === draft.mergeIntoId);
      if (existing) {
        // Add the new units after the ones already there (only the syllabus field changes)
        updateSubject(existing.id, { syllabus: { units: [...existing.syllabus.units, ...syllabus.units] } });
      } else {
        const credits = draft.credits.trim() === "" ? null : Number(draft.credits);
        addSubject({
          ...createSubject({ name: draft.name, code: draft.code, faculty: "", credits, minAttendance: null }),
          syllabus,
        });
      }
    }
    setSavedCount(chosen.length);
    setEdited(null);
    clearImportJob("syllabus");
    setError("");
  }

  function reset() {
    setEdited(null);
    setSavedCount(null);
    clearImportJob("syllabus");
    setError("");
  }

  // A running or finished import keeps the panel open, even after switching pages
  if (!open && !job) {
    return (
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-card border border-dashed border-border p-4 text-sm">
        <span className="flex-1 text-text-muted">Have the syllabus as a PDF, Word file or photo? Let AI fill in subjects and units, then check them.</span>
        <button type="button" onClick={() => setOpen(true)} className="rounded-control border border-accent px-3 py-1.5 text-accent hover:bg-accent-soft">
          Import from a file
        </button>
      </div>
    );
  }

  return (
    <div className="mb-6 rounded-card border border-accent bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <p className="kicker">Import syllabus with AI</p>
        <button type="button" onClick={() => { reset(); setOpen(false); }} className="text-xs text-text-muted hover:text-text">
          Close
        </button>
      </div>

      {stage === "idle" && (
        <>
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-control border border-dashed border-border px-4 py-6 text-center text-sm hover:bg-surface-muted">
            <span className="font-medium">Choose a PDF, Word file or photo</span>
            <span className="text-xs text-text-muted">Syllabus or course outline · up to 10 MB · on a phone you can take a photo</span>
            <input
              type="file"
              accept={IMPORT_ACCEPT}
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="sr-only" // visually hidden, but still usable: the whole label opens the file picker
            />
          </label>
          <p className="mt-2 text-xs text-text-muted">
            The file (or a Word file&apos;s text) is sent to the AI to read it and isn&apos;t stored. You&apos;ll check everything before it&apos;s saved.
          </p>
        </>
      )}

      {stage === "reading" && job && <ImportProgress job={job} what="syllabus" />}

      {stage === "review" && drafts && (
        <>
          <p className="mb-3 text-sm text-text-muted">
            Found {drafts.length} {drafts.length === 1 ? "subject" : "subjects"}. AI can misread codes and credits — check them, edit anything, untick what you don&apos;t want.
          </p>
          <div className="flex flex-col gap-3">
            {drafts.map((draft, index) => (
              <div key={index} className={`rounded-control border border-border p-3 ${draft.include ? "" : "opacity-60"}`}>
                <label className="mb-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={draft.include} onChange={() => updateDraft(index, { include: !draft.include })} className="h-4 w-4 accent-accent" />
                  Import this subject
                </label>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  <label className="flex flex-col gap-1 text-xs text-text-muted sm:col-span-2">
                    Name
                    <input value={draft.name} onChange={(e) => updateDraft(index, { name: e.target.value })} className={inputClasses} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-text-muted">
                    Code
                    <input value={draft.code} onChange={(e) => updateDraft(index, { code: e.target.value })} className={inputClasses} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-text-muted">
                    Credits
                    <input value={draft.credits} onChange={(e) => updateDraft(index, { credits: e.target.value })} inputMode="decimal" className={inputClasses} />
                  </label>
                </div>

                <label className="mt-2 flex flex-col gap-1 text-xs text-text-muted">
                  Save as
                  <select
                    value={draft.mergeIntoId ?? ""}
                    onChange={(e) => updateDraft(index, { mergeIntoId: e.target.value || null })}
                    className={inputClasses}
                  >
                    <option value="">A new subject</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        Add units to existing: {subject.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="mt-3 flex flex-col gap-2">
                  {draft.units.map((unit, unitIndex) => (
                    <div key={unitIndex} className="rounded-control bg-surface-muted p-2">
                      <input
                        value={unit.title}
                        onChange={(e) => updateUnit(index, unitIndex, { title: e.target.value })}
                        aria-label="Unit title"
                        className={`${inputClasses} font-medium`}
                      />
                      <textarea
                        value={unit.topicsText}
                        onChange={(e) => updateUnit(index, unitIndex, { topicsText: e.target.value })}
                        rows={Math.min(8, Math.max(2, unit.topicsText.split("\n").length))}
                        aria-label={`Topics in ${unit.title}, one per line`}
                        className={`${inputClasses} mt-1`}
                      />
                    </div>
                  ))}
                  {draft.units.length === 0 && <p className="text-xs text-text-muted">No units found for this subject.</p>}
                  <p className="text-xs text-text-muted">Topics: one per line.</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={handleSave} className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90">
              Save {drafts.filter((d) => d.include).length} {drafts.filter((d) => d.include).length === 1 ? "subject" : "subjects"}
            </button>
            <button type="button" onClick={reset} className="rounded-control px-3 py-2 text-sm text-text-muted hover:text-text">
              Start over
            </button>
          </div>
        </>
      )}

      {stage === "saved" && (
        <div className="py-2 text-sm">
          <p>
            Saved {savedCount} {savedCount === 1 ? "subject" : "subjects"}. Open each one to tick topics, set its attendance rule and add exams.
          </p>
          <button type="button" onClick={reset} className="mt-2 text-accent">
            Import another file
          </button>
        </div>
      )}

      {(error || jobError) && <p className="mt-2 text-sm text-danger">{error || jobError}</p>}
    </div>
  );
}
