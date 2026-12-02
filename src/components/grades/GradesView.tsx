"use client";

import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import Link from "next/link";
import { useGradeSettings, useSubjects } from "@/hooks/useStudyData";
import type { GradeBand, PastSemester } from "@/lib/grades";
import { DEFAULT_GRADE_SCALE, cgpa, formatGpa, gradeFor, projectedPercent, sgpaNeededFor, weightedGpa } from "@/lib/grades";
import { sortSubjects } from "@/lib/subjects";
import { BigFigure, Column, HandNote } from "@/components/ui/journal";
import { cardClasses, inputClasses, secondaryButton } from "@/components/ui/styles";
import SubjectGrades from "./SubjectGrades";

/*
  Grades: projected SGPA from this semester's marks, CGPA including past
  semesters, and what you need to reach a target. All maths is in src/lib/grades.ts.
*/
export default function GradesView() {
  const { subjects, loading, updateSubject } = useSubjects();
  const { gradeSettings, loading: settingsLoading, updateGradeSettings } = useGradeSettings();
  const [targetText, setTargetText] = useState("");

  if (loading || settingsLoading) return <p className="font-hand text-2xl text-text-muted">Adding up your marks…</p>;

  const scale = gradeSettings.scale?.length ? gradeSettings.scale : DEFAULT_GRADE_SCALE;
  const past = gradeSettings.pastSemesters ?? [];

  // Projected grade points per subject (only subjects with credits and some marks)
  const projected = subjects
    .map((subject) => {
      const percent = projectedPercent(subject.assessments ?? []);
      return percent === null || subject.credits === null ? null : { points: gradeFor(percent, scale).points, credits: subject.credits };
    })
    .filter((item): item is { points: number; credits: number } => item !== null); // keep only the real values
  const sgpa = weightedGpa(projected);
  const currentCredits = projected.reduce((sum, item) => sum + item.credits, 0);
  const overall = cgpa(past, sgpa === null ? null : { sgpa, credits: currentCredits });
  const target = gradeSettings.targetCgpa;
  const needed = target === null ? null : sgpaNeededFor(target, past, currentCredits || subjects.reduce((sum, s) => sum + (s.credits ?? 0), 0));

  function savePast(next: PastSemester[]) {
    updateGradeSettings({ pastSemesters: next });
  }

  function saveTarget() {
    const value = Number(targetText);
    if (targetText.trim() === "") updateGradeSettings({ targetCgpa: null });
    else if (value > 0 && value <= 10) updateGradeSettings({ targetCgpa: value });
    setTargetText("");
  }

  return (
    <>
      <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="border-t-2 border-ink pt-2">
          <BigFigure label="Projected SGPA" value={formatGpa(sgpa)} note={sgpa === null ? "add marks below" : `over ${currentCredits} credits`} />
        </div>
        <div className="border-t-2 border-ink pt-2">
          <BigFigure label="CGPA" value={formatGpa(overall)} note={past.length === 0 ? "add past semesters below" : `${past.length} past ${past.length === 1 ? "semester" : "semesters"} + this one`} />
        </div>
        <div className="border-t-2 border-ink pt-2">
          <BigFigure label="Target CGPA" value={target === null ? "—" : target.toFixed(2)} />
          {needed !== null && (
            <HandNote tone={needed > 10 ? "red" : "ink"} className="text-lg">
              {needed > 10 ? "not reachable this semester" : needed <= 0 ? "already safe ✓" : `needs SGPA ${formatGpa(needed)} this sem`}
            </HandNote>
          )}
          <div className="mt-1 flex gap-1">
            <input value={targetText} onChange={(e) => setTargetText(e.target.value)} inputMode="decimal" placeholder={target === null ? "e.g. 9" : "change"} aria-label="Target CGPA" className={`${inputClasses} py-1`} />
            <button type="button" onClick={saveTarget} className={`${secondaryButton} py-1`}>
              Set
            </button>
          </div>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className={cardClasses}>
          <EmptyState>
            Add your subjects first on the <Link href="/subjects" className="text-accent">Subjects page</Link> (with credits).
          </EmptyState>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {sortSubjects(subjects).map((subject) => (
            <SubjectGrades key={subject.id} subject={subject} scale={scale} onSave={(assessments) => updateSubject(subject.id, { assessments })} />
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <Column kicker="Past semesters">
          <PastSemesters past={past} onSave={savePast} />
        </Column>
        <Column kicker="Grade scale">
          <ScaleEditor scale={scale} onSave={(next) => updateGradeSettings({ scale: next })} />
        </Column>
      </div>
    </>
  );
}

function PastSemesters({ past, onSave }: { past: PastSemester[]; onSave: (next: PastSemester[]) => void }) {
  const [label, setLabel] = useState("");
  const [sgpa, setSgpa] = useState("");
  const [credits, setCredits] = useState("");
  const [error, setError] = useState("");

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const sgpaNumber = Number(sgpa);
    const creditsNumber = Number(credits);
    if (!(sgpaNumber >= 0 && sgpaNumber <= 10) || sgpa.trim() === "") return setError("SGPA should be between 0 and 10.");
    if (!(creditsNumber > 0)) return setError("Enter that semester's total credits.");
    onSave([...past, { id: crypto.randomUUID(), label: label.trim() || `Semester ${past.length + 1}`, sgpa: sgpaNumber, credits: creditsNumber }]);
    setLabel("");
    setSgpa("");
    setCredits("");
    setError("");
  }

  return (
    <>
      <ul className="ruled">
        {past.map((semester) => (
          <li key={semester.id} className="flex h-8 items-end justify-between pb-1 text-sm">
            <span>{semester.label}</span>
            <span className="text-text-muted">
              SGPA <span className="font-display text-lg text-text">{formatGpa(semester.sgpa)}</span> · {semester.credits} credits{" "}
              <button type="button" onClick={() => onSave(past.filter((s) => s.id !== semester.id))} aria-label={`Remove ${semester.label}`} className="ml-2 hover:text-danger">
                ×
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-2 grid grid-cols-[2fr_1fr_1fr_auto] gap-2">
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={`Semester ${past.length + 1}`} aria-label="Semester name" className={inputClasses} />
        <input value={sgpa} onChange={(e) => setSgpa(e.target.value)} inputMode="decimal" placeholder="SGPA" aria-label="SGPA" className={inputClasses} />
        <input value={credits} onChange={(e) => setCredits(e.target.value)} inputMode="numeric" placeholder="Credits" aria-label="Credits" className={inputClasses} />
        <button type="submit" className={secondaryButton}>
          Add
        </button>
      </form>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </>
  );
}

function ScaleEditor({ scale, onSave }: { scale: GradeBand[]; onSave: (next: GradeBand[]) => void }) {
  const [rows, setRows] = useState(() => scale.map((band) => ({ ...band, minText: String(band.minPercent), pointsText: String(band.points) })));
  const [error, setError] = useState("");

  function save() {
    const next = rows.map((row) => ({ grade: row.grade.trim(), points: Number(row.pointsText), minPercent: Number(row.minText) }));
    if (next.some((band) => band.grade === "" || Number.isNaN(band.points) || Number.isNaN(band.minPercent) || band.minPercent < 0 || band.minPercent > 100)) {
      return setError("Each grade needs a name, points and a minimum % from 0 to 100.");
    }
    onSave(next);
    setError("");
  }

  return (
    <>
      <p className="mb-2 text-xs text-text-muted">A common 10-point scale. Check it against your university&apos;s rules and change anything that differs.</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="kicker text-left">
            <th className="font-normal">Grade</th>
            <th className="font-normal">Points</th>
            <th className="font-normal">From %</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-rule">
              <td className="py-1 pr-2">
                <input value={row.grade} onChange={(e) => setRows(rows.map((r, i) => (i === index ? { ...r, grade: e.target.value } : r)))} aria-label="Grade" className={`${inputClasses} py-1`} />
              </td>
              <td className="py-1 pr-2">
                <input value={row.pointsText} onChange={(e) => setRows(rows.map((r, i) => (i === index ? { ...r, pointsText: e.target.value } : r)))} aria-label={`Points for ${row.grade}`} className={`${inputClasses} py-1`} />
              </td>
              <td className="py-1">
                <input value={row.minText} onChange={(e) => setRows(rows.map((r, i) => (i === index ? { ...r, minText: e.target.value } : r)))} aria-label={`Minimum % for ${row.grade}`} className={`${inputClasses} py-1`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={save} className={`${secondaryButton} mt-2`}>
        Save scale
      </button>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </>
  );
}
