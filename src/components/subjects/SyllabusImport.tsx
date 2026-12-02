"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { clearImportJob, dropImportTarget, startImport, useImportJob } from "@/lib/importJobs";
import ImportProgress from "@/components/imports/ImportProgress";
import type { Subject } from "@/lib/subjects";
import { createSubject } from "@/lib/subjects";
import type { ExtractedSubject, ExtractedUnit } from "@/lib/syllabusImport";
import { IMPORT_ACCEPT, IMPORT_MAX_BYTES, IMPORT_TYPES_TEXT, linesToTopics, looksImportable, unitsToSyllabus } from "@/lib/syllabusImport";
import { importChanges, matchSubject, mergeSyllabus, nameFromFile } from "@/lib/syllabusMatch";

/*
  AI import: upload a syllabus PDF, Word file or photo → the AI reads it →
  you REVIEW and edit → only then is anything saved. Two places use it:
    - the Subjects page: the app works out which subject each syllabus is
    - inside a subject (`into`): it goes into that subject
*/

type SyllabusImportProps = {
  subjects: Subject[];
  addSubject: (subject: Subject) => void;
  updateSubject: (id: string, changes: Partial<Subject>) => void;
  into?: Subject;
};

const NEW = "new"; // "save as a new subject"
const UNDECIDED = ""; // the person has to choose

// One subject in the review screen. Everything is editable text until saved.
type Draft = {
  include: boolean;
  saveAs: string; // NEW, UNDECIDED, or the id of one of your subjects
  hint: "new" | "code" | "name" | "initials" | "unsure"; // how we came to saveAs (for the label)
  name: string;
  nameGuessed: boolean; // the document had no title, so it's from the file name
  code: string;
  credits: string;
  units: { title: string; topicsText: string }[]; // topics edited as one per line
};

type Stage = "idle" | "reading" | "review" | "saved";

const inputClasses =
  "w-full rounded-control border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent";

/** The AI's answer as editable drafts, each already matched to your subjects. */
function makeDrafts(found: ExtractedSubject[], subjects: Subject[], fileName: string, into?: Subject): Draft[] {
  const matches = found.map((extracted) => matchSubject(into ? [into] : subjects, extracted));
  // Inside a subject with several in the file: tick only the one that's clearly this subject
  const best = matches.findIndex((match) => match.kind === "match");
  return found.map((extracted, index) => {
    const match = matches[index];
    const saveAs = into ? into.id : match.kind === "match" ? match.subject.id : match.kind === "new" ? NEW : UNDECIDED;
    return {
      include: into ? (found.length === 1 ? true : index === best) : true,
      saveAs,
      hint: match.kind === "match" ? match.why : match.kind,
      name: extracted.name || (found.length === 1 ? nameFromFile(fileName) : ""),
      nameGuessed: extracted.name === "",
      code: extracted.code,
      credits: extracted.credits === null ? "" : String(extracted.credits),
      units: extracted.units.map((unit) => ({ title: unit.title, topicsText: unit.topics.join("\n") })),
    };
  });
}

/** The reviewed text boxes back into units, without the empty ones. */
function draftUnits(draft: Draft): ExtractedUnit[] {
  return draft.units
    .map((unit, i) => ({ title: unit.title.trim(), topics: linesToTopics(unit.topicsText), number: i + 1 }))
    .filter((unit) => unit.title !== "" || unit.topics.length > 0)
    .map((unit) => ({ title: unit.title || `Unit ${unit.number}`, topics: unit.topics }));
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "adds 1 unit and 4 topics · 9 topics already there" */
function mergeSummary(subject: Subject, units: ExtractedUnit[]): string {
  const { newUnits, newTopics, alreadyThere } = mergeSyllabus(subject.syllabus, units);
  const adds = newUnits + newTopics === 0 ? "nothing new to add" : `adds ${count(newUnits, "unit")} and ${count(newTopics, "topic")}`;
  return alreadyThere > 0 ? `${adds} · ${count(alreadyThere, "topic")} already there (your ticks stay)` : adds;
}

export default function SyllabusImport({ subjects, addSubject, updateSubject, into }: SyllabusImportProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [edited, setEdited] = useState<Draft[] | null>(null); // your edits to the AI's draft
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<string | null>(null); // what was saved, in words
  // The upload lives in an app-wide store, so it survives switching pages. Only show the one started HERE.
  const anyJob = useImportJob("syllabus");
  const job = anyJob && anyJob.targetId === into?.id ? anyJob : undefined;
  const busyElsewhere = anyJob?.status === "running" && !job;
  const found = job?.status === "done" ? ((job.result as { subjects?: ExtractedSubject[] }).subjects ?? []) : null;

  // Your edits if you've made any, otherwise built from the finished job
  const drafts: Draft[] | null = edited ?? (job && found && found.length > 0 ? makeDrafts(found, subjects, job.fileName, into) : null);
  const stage: Stage = saved !== null ? "saved" : drafts ? "review" : job?.status === "running" ? "reading" : "idle";
  const jobError = job?.status === "error" ? job.error : found && found.length === 0 ? "No syllabus found in that file. Try a clearer PDF, Word file or photo." : "";
  const chosen = drafts?.filter((draft) => draft.include) ?? [];

  function handleFile(file: File | undefined) {
    if (!file || !user) return;
    setError("");
    setSaved(null);
    setEdited(null);
    // Check here too, so the user gets an instant answer (the server checks again)
    if (!looksImportable(file)) return setError(`Upload ${IMPORT_TYPES_TEXT}.`);
    if (file.size > IMPORT_MAX_BYTES) return setError("That file is too big (10 MB max).");
    if (busyElsewhere) return setError("Another syllabus is still being read. Try again when it's done.");
    clearImportJob("syllabus");
    void startImport("syllabus", file, user, into?.id); // keeps going even if you leave this page
  }

  // Change one draft (by position) without touching the others
  function updateDraft(index: number, changes: Partial<Draft>) {
    if (!drafts) return;
    setError("");
    setEdited(drafts.map((draft, i) => (i === index ? { ...draft, ...changes } : draft)));
  }

  function updateUnit(draftIndex: number, unitIndex: number, changes: Partial<Draft["units"][number]>) {
    if (!drafts) return;
    updateDraft(draftIndex, { units: drafts[draftIndex].units.map((unit, i) => (i === unitIndex ? { ...unit, ...changes } : unit)) });
  }

  function handleSave() {
    // Check everything first, so we never save half of the list
    if (chosen.length === 0) return setError("Tick what you want to import.");
    for (const draft of chosen) {
      if (draft.saveAs === UNDECIDED) return setError(`Choose where "${draft.name || "the unnamed subject"}" should go.`);
      if (draft.saveAs === NEW && draft.name.trim() === "") return setError("Every new subject needs a name.");
      const credits = draft.credits.trim() === "" ? null : Number(draft.credits);
      if (credits !== null && (Number.isNaN(credits) || credits < 0 || credits > 20)) return setError(`Check the credits for "${draft.name}".`);
    }

    let added = 0;
    const merged = new Map<string, Subject>(); // subjects changed so far, so two drafts for one subject build on each other
    for (const draft of chosen) {
      const units = draftUnits(draft);
      const credits = draft.credits.trim() === "" ? null : Number(draft.credits);
      const existing = merged.get(draft.saveAs) ?? subjects.find((s) => s.id === draft.saveAs);
      if (existing) {
        const changes = importChanges(existing, { code: draft.code, credits, units });
        merged.set(existing.id, { ...existing, ...changes });
        updateSubject(existing.id, changes);
      } else {
        added += 1;
        addSubject({ ...createSubject({ name: draft.name, code: draft.code, faculty: "", credits, minAttendance: null }), syllabus: unitsToSyllabus(units) });
      }
    }
    const parts = [added > 0 ? `${count(added, "new subject")} added` : "", merged.size > 0 ? `${count(merged.size, "subject")} updated` : ""].filter(Boolean);
    setSaved(into ? "Syllabus added to this subject." : `${parts.join(", ")}.`);
    setEdited(null);
    clearImportJob("syllabus");
    setError("");
  }

  function reset() {
    setEdited(null);
    setSaved(null);
    if (job) clearImportJob("syllabus");
    setError("");
  }

  // A running or finished import keeps the panel open, even after switching pages
  if (!open && !job) {
    return (
      <div className="mb-3 flex flex-wrap items-center gap-3 rounded-card border border-dashed border-border p-4 text-sm">
        <span className="min-w-48 flex-1 text-text-muted">
          {into ? "Have this subject's syllabus as a PDF, Word file or photo?" : "Upload any syllabus (PDF, Word or photo). We'll work out which subject it is, and you check it before it's saved."}
        </span>
        <button type="button" onClick={() => setOpen(true)} className="rounded-control border border-accent px-3 py-1.5 text-accent hover:bg-accent-soft">
          {into ? "Import syllabus" : "Import from a file"}
        </button>
      </div>
    );
  }

  return (
    <div className="mb-6 rounded-card border border-accent bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <p className="kicker">{into ? `Import syllabus into ${into.name}` : "Import syllabus with AI"}</p>
        <button type="button" onClick={() => { reset(); setOpen(false); }} className="text-xs text-text-muted hover:text-text">
          Close
        </button>
      </div>

      {stage === "idle" && (
        <>
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-control border border-dashed border-border px-4 py-6 text-center text-sm hover:bg-surface-muted">
            <span className="font-medium">Choose a PDF, Word file or photo</span>
            <span className="text-xs text-text-muted">
              {into ? "Only this subject is changed" : "One subject or a whole semester: the name, code and units are read from the file"} · up to 10 MB
            </span>
            <input
              type="file"
              accept={IMPORT_ACCEPT}
              onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }}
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
            {into && drafts.length > 1
              ? `That file has ${drafts.length} subjects. Pick the one that belongs to ${into.name}.`
              : `Found ${count(drafts.length, "subject")}. AI can misread codes and credits, so check them and edit anything.`}
          </p>
          <div className="flex flex-col gap-3">
            {drafts.map((draft, index) => {
              const target = subjects.find((s) => s.id === draft.saveAs);
              const otherSubject = into !== undefined && draft.include && draft.hint === "new"; // looks like a different subject
              return (
                <div key={index} className={`rounded-control border border-border p-3 ${draft.include ? "" : "opacity-60"}`}>
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                    <label className="flex items-center gap-2">
                      {into && drafts.length > 1 ? (
                        <input type="radio" name="syllabus-pick" checked={draft.include} onChange={() => setEdited(drafts.map((d, i) => ({ ...d, include: i === index })))} className="h-4 w-4 accent-accent" />
                      ) : (
                        <input type="checkbox" checked={draft.include} onChange={() => updateDraft(index, { include: !draft.include })} className="h-4 w-4 accent-accent" />
                      )}
                      <span className="font-medium">{draft.name || "No name in the file"}</span>
                    </label>
                    {!into && <MatchLabel draft={draft} target={target} />}
                  </div>

                  {!into && (
                    <label className="mb-2 flex flex-col gap-1 text-xs text-text-muted">
                      Where it goes
                      <select value={draft.saveAs} onChange={(e) => updateDraft(index, { saveAs: e.target.value })} className={inputClasses}>
                        {draft.hint === "unsure" && <option value={UNDECIDED}>Choose…</option>}
                        <option value={NEW}>A new subject</option>
                        {subjects.map((subject) => (
                          <option key={subject.id} value={subject.id}>Add to {subject.name}{subject.code ? ` (${subject.code})` : ""}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  {otherSubject && (
                    <div className="mb-2 rounded-control bg-warning-soft p-2 text-sm">
                      <p>This looks like <strong>{draft.name || "another subject"}</strong>, not <strong>{into.name}</strong>.</p>
                      <button
                        type="button"
                        onClick={() => { setEdited(null); dropImportTarget("syllabus"); router.push("/subjects"); }}
                        className="mt-1 text-accent underline"
                      >
                        Sort it out on the Subjects page instead
                      </button>
                    </div>
                  )}

                  {target && draft.include && <p className="mb-2 text-xs text-text-muted">{mergeSummary(target, draftUnits(draft))}</p>}

                  {draft.saveAs === NEW && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <label className="flex flex-col gap-1 text-xs text-text-muted sm:col-span-2">
                        {draft.nameGuessed ? "Name (the file had none, please check)" : "Name"}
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
                  )}

                  {draft.include && (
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
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={handleSave} className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90">
              {into ? `Add to ${into.name}` : `Save ${count(chosen.length, "subject")}`}
            </button>
            <button type="button" onClick={reset} className="rounded-control px-3 py-2 text-sm text-text-muted hover:text-text">
              Start over
            </button>
          </div>
        </>
      )}

      {stage === "saved" && (
        <div className="py-2 text-sm">
          <p>{saved} {!into && "Open each one to tick topics, set its attendance rule and add exams."}</p>
          <button type="button" onClick={reset} className="mt-2 text-accent">
            Import another file
          </button>
        </div>
      )}

      {(error || jobError) && <p className="mt-2 text-sm text-danger" role="alert">{error || jobError}</p>}
    </div>
  );
}

/** Says in plain words where this syllabus will go, and why. */
function MatchLabel({ draft, target }: { draft: Draft; target: Subject | undefined }) {
  const reasons: Partial<Record<Draft["hint"], string>> = { code: "same code", name: "same name", initials: "same initials" };
  const why = reasons[draft.hint];
  const [text, style] =
    draft.saveAs === UNDECIDED
      ? ["Not sure, pick one", "bg-warning-soft text-warning"]
      : target
        ? [`${why ? "Matches your" : "Adds to"} ${target.name}${why ? ` (${why})` : ""}`, "bg-success-soft text-success"]
        : ["New subject", "bg-accent-soft text-accent"];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs ${style}`}>{text}</span>;
}
