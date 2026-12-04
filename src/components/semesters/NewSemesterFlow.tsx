"use client";

import { useState } from "react";
import Link from "next/link";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useGradeSettings, useSemesters, useSubjects, useTasks } from "@/hooks/useStudyData";
import { useSemesterActions } from "@/hooks/useSemesterActions";
import { useToday } from "@/hooks/useToday";
import { DEFAULT_GRADE_SCALE, formatGpa } from "@/lib/grades";
import { guessName, nextName, semesterResult } from "@/lib/semesters";
import { cardClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

const STEPS = ["Your marks", "What comes with you", "Name the new semester"];

/*
  Start a new semester in three steps. Nothing is deleted: this semester's
  subjects, attendance and timetable are put away (and can be reopened).
*/
export default function NewSemesterFlow({ onDone }: { onDone: () => void }) {
  const { subjects } = useSubjects();
  const { semesters } = useSemesters();
  const { tasks } = useTasks();
  const { decks } = useFlashcards();
  const { gradeSettings } = useGradeSettings();
  const { startNewSemester } = useSemesterActions();
  const today = useToday();
  const [step, setStep] = useState(0);
  const [endingName, setEndingName] = useState(() => (today ? guessName(semesters, today) : ""));
  const [newName, setNewName] = useState(() => nextName(endingName));
  const [saveSgpa, setSaveSgpa] = useState(true);
  const [sgpaText, setSgpaText] = useState("");
  const openTasks = tasks.filter((task) => !task.done);
  const [archiveTasks, setArchiveTasks] = useState(false);
  const [archiveDeckIds, setArchiveDeckIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const result = semesterResult(subjects, gradeSettings.scale?.length ? gradeSettings.scale : DEFAULT_GRADE_SCALE);
  // You can type the official SGPA over the projected one
  const typed = sgpaText.trim() === "" ? null : Number(sgpaText);
  const sgpa = typed !== null && Number.isFinite(typed) && typed >= 0 && typed <= 10 ? typed : result.sgpa;
  const badSgpa = sgpaText.trim() !== "" && sgpa === result.sgpa;

  async function finish() {
    if (endingName.trim() === "" || newName.trim() === "") return setError("Give both semesters a name.");
    if (newName.trim() === endingName.trim()) return setError("The new semester needs a different name.");
    setBusy(true);
    setError("");
    try {
      await startNewSemester({
        endingName: endingName.trim(),
        newName: newName.trim(),
        sgpa: saveSgpa ? sgpa : null,
        credits: result.credits,
        archiveTaskIds: archiveTasks ? openTasks.map((task) => task.id) : [],
        archiveDeckIds,
      });
      onDone();
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Nothing was hidden; check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <section className={`${cardClasses} p-5`} data-no-reload>
      <p className="kicker">Step {step + 1} of {STEPS.length}</p>
      <h2 className="mb-3 border-b border-ink pb-1 font-display text-3xl">{STEPS[step]}</h2>

      {step === 0 && (
        <div className="flex flex-col gap-3 text-sm">
          <label className="flex flex-col gap-1 text-text-muted">
            This semester is called
            <input value={endingName} onChange={(e) => { setEndingName(e.target.value); setNewName(nextName(e.target.value) || newName); }} className={inputClasses} />
          </label>
          <p>
            Projected SGPA from your marks: <span className="font-display text-3xl">{formatGpa(result.sgpa)}</span>
            <span className="text-text-muted"> over {result.credits} credits</span>
          </p>
          {result.missing.length > 0 && (
            <p className="rounded-control bg-warning-soft p-2">
              Not counted (no credits or no marks yet): {result.missing.join(", ")}. <Link href="/grades" className="text-accent underline">Add them on the Grades page</Link> first if they should count.
            </p>
          )}
          <label className="flex flex-col gap-1 text-text-muted">
            Already have your official SGPA? (optional)
            <input value={sgpaText} onChange={(e) => setSgpaText(e.target.value)} inputMode="decimal" placeholder={formatGpa(result.sgpa)} className={`${inputClasses} w-32`} />
          </label>
          {badSgpa && <p className="text-danger">An SGPA is a number from 0 to 10.</p>}
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={saveSgpa} onChange={(e) => setSaveSgpa(e.target.checked)} disabled={sgpa === null || result.credits === 0} className="h-4 w-4 accent-accent" />
            Add {formatGpa(sgpa)} to my CGPA as “{endingName || "this semester"}”
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-4 text-sm">
          <p className="text-text-muted">This semester&apos;s subjects, attendance and timetable are put away, not deleted. Notes, pages, your mood log and pet always stay.</p>
          <div>
            <p className="kicker mb-1">Open tasks ({openTasks.length})</p>
            <label className="flex items-center gap-2"><input type="radio" checked={!archiveTasks} onChange={() => setArchiveTasks(false)} className="accent-accent" /> Keep them</label>
            <label className="flex items-center gap-2"><input type="radio" checked={archiveTasks} onChange={() => setArchiveTasks(true)} className="accent-accent" /> Put them away with this semester</label>
          </div>
          <div>
            <p className="kicker mb-1">Flashcard decks (kept by default: spaced repetition works across semesters)</p>
            {decks.length === 0 ? <p className="text-text-muted">No decks.</p> : decks.map((deck) => (
              <label key={deck.id} className="flex items-center gap-2">
                <input type="checkbox" checked={!archiveDeckIds.includes(deck.id)} onChange={(e) => setArchiveDeckIds(e.target.checked ? archiveDeckIds.filter((id) => id !== deck.id) : [...archiveDeckIds, deck.id])} className="h-4 w-4 accent-accent" />
                Keep {deck.name}
              </label>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-3 text-sm">
          <label className="flex flex-col gap-1 text-text-muted">
            The new semester is called
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Semester 4" className={inputClasses} autoFocus />
          </label>
          <ul className="list-disc pl-5 text-text-muted">
            <li>{subjects.length} subjects go to the archive as “{endingName}”.</li>
            {saveSgpa && sgpa !== null && result.credits > 0 && <li>SGPA {formatGpa(sgpa)} is added to your CGPA.</li>}
            {archiveTasks && <li>{openTasks.length} open tasks are put away.</li>}
            {archiveDeckIds.length > 0 && <li>{archiveDeckIds.length} decks are put away.</li>}
            <li>You can reopen “{endingName}” any time from this page.</li>
          </ul>
        </div>
      )}

      {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={step === 0 ? onDone : () => setStep(step - 1)} className={secondaryButton}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={() => setStep(step + 1)} disabled={badSgpa || endingName.trim() === ""} className={primaryButton}>Next</button>
        ) : (
          <button type="button" onClick={finish} disabled={busy} className={primaryButton}>{busy ? "Starting…" : `Start ${newName || "the new semester"}`}</button>
        )}
      </div>
    </section>
  );
}
