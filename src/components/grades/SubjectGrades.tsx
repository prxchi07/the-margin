"use client";

import { useState } from "react";
import type { Subject } from "@/lib/subjects";
import type { Assessment, GradeBand } from "@/lib/grades";
import { amityTemplate, gradeFor, percentSoFar, projectedPercent, remainingWeight, requirementFor, totalWeight } from "@/lib/grades";
import { HandNote, Stamp, tiltFor, SubjectDot } from "@/components/ui/journal";
import { cardClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

type SubjectGradesProps = {
  subject: Subject;
  scale: GradeBand[];
  onSave: (assessments: Assessment[]) => void;
};

// Text-box values for one row while editing (numbers are typed as text)
type Row = { id: string; name: string; maxMarks: string; weight: string; scored: string };

const toRows = (assessments: Assessment[]): Row[] =>
  assessments.map((a) => ({ id: a.id, name: a.name, maxMarks: String(a.maxMarks), weight: String(a.weight), scored: a.scored === null ? "" : String(a.scored) }));

/*
  One subject's marks. You edit a draft table and press Save; then the
  projected grade and "what you need" update. Nothing is saved while typing.
*/
export default function SubjectGrades({ subject, scale, onSave }: SubjectGradesProps) {
  const saved = subject.assessments ?? [];
  const [rows, setRows] = useState<Row[]>(() => toRows(saved));
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");

  function change(index: number, changes: Partial<Row>) {
    setRows(rows.map((row, i) => (i === index ? { ...row, ...changes } : row)));
    setDirty(true);
    setError("");
  }

  function save() {
    const assessments: Assessment[] = [];
    for (const row of rows) {
      const maxMarks = Number(row.maxMarks);
      const weight = Number(row.weight);
      const scored = row.scored.trim() === "" ? null : Number(row.scored);
      if (row.name.trim() === "") return setError("Every row needs a name.");
      if (!(maxMarks > 0) || !(weight >= 0)) return setError(`Check the max marks and weight for "${row.name}".`);
      if (scored !== null && (Number.isNaN(scored) || scored < 0 || scored > maxMarks)) return setError(`"${row.name}": marks must be between 0 and ${maxMarks}.`);
      assessments.push({ id: row.id, name: row.name.trim(), maxMarks, weight, scored });
    }
    if (Math.round(totalWeight(assessments)) !== 100 && assessments.length > 0) {
      return setError(`The weights add up to ${totalWeight(assessments)}, not 100. Adjust them so the final is out of 100.`);
    }
    onSave(assessments);
    setDirty(false);
  }

  // ----- what the saved marks mean -----
  const projected = projectedPercent(saved);
  const soFar = percentSoFar(saved);
  const grade = projected === null ? null : gradeFor(projected, scale);
  const left = remainingWeight(saved);
  const remaining = saved.filter((a) => a.scored === null);
  // Targets worth showing: the grades from the one you're heading for upwards (max 3)
  const targets = [...scale]
    .sort((a, b) => a.minPercent - b.minPercent)
    .filter((band) => band.points > 0 && (grade === null || band.minPercent >= grade.minPercent))
    .slice(0, 3);

  /** "52/70 in End-term" when one assessment is left, else "74% on the rest". */
  function needText(percentOnRest: number): string {
    if (remaining.length === 1) {
      const only = remaining[0];
      return `${Math.ceil((percentOnRest / 100) * only.maxMarks)}/${only.maxMarks} in ${only.name}`;
    }
    return `${Math.ceil(percentOnRest)}% on the rest`;
  }

  return (
    <section className={cardClasses}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-2xl leading-tight"><SubjectDot subjectId={subject.id} />{subject.name}</p>
          <p className="kicker">{[subject.code, subject.credits !== null ? `${subject.credits} credits` : "credits not set"].filter(Boolean).join(" · ")}</p>
        </div>
        {grade && projected !== null && (
          <Stamp value={grade.grade} label={`${Math.round(projected)}%`} tone={grade.points >= 8 ? "good" : grade.points >= 6 ? "edge" : "bad"} tilt={tiltFor(subject.id) * 3} size={60} />
        )}
      </div>

      {rows.length === 0 ? (
        <div className="py-2">
          <p className="text-sm text-text-muted">No marks yet. Start from a common evaluation scheme and adjust it to yours.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setRows(toRows(amityTemplate(() => crypto.randomUUID())));
                setDirty(true);
              }}
              className={secondaryButton}
            >
              Use Amity-style scheme (30 internal + 70 end-term)
            </button>
            <button
              type="button"
              onClick={() => {
                setRows([{ id: crypto.randomUUID(), name: "Final exam", maxMarks: "100", weight: "100", scored: "" }]);
                setDirty(true);
              }}
              className={secondaryButton}
            >
              One exam out of 100
            </button>
          </div>
        </div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="kicker text-left">
              <th className="pb-1 font-normal">Assessment</th>
              <th className="pb-1 font-normal">Marks</th>
              <th className="pb-1 font-normal">Out of</th>
              <th className="pb-1 font-normal">Weight</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-rule">
                <td className="min-w-40 py-1 pr-2">
                  <input value={row.name} onChange={(e) => change(index, { name: e.target.value })} aria-label="Assessment name" className={`${inputClasses} py-1`} />
                </td>
                <td className="w-20 py-1 pr-2">
                  <input value={row.scored} onChange={(e) => change(index, { scored: e.target.value })} inputMode="decimal" placeholder="—" aria-label={`Marks in ${row.name}`} className={`${inputClasses} py-1`} />
                </td>
                <td className="w-16 py-1 pr-2">
                  <input value={row.maxMarks} onChange={(e) => change(index, { maxMarks: e.target.value })} inputMode="decimal" aria-label={`Maximum marks for ${row.name}`} className={`${inputClasses} py-1`} />
                </td>
                <td className="w-16 py-1 pr-2">
                  <input value={row.weight} onChange={(e) => change(index, { weight: e.target.value })} inputMode="decimal" aria-label={`Weight of ${row.name}`} className={`${inputClasses} py-1`} />
                </td>
                <td className="w-8 py-1 text-right">
                  <button type="button" onClick={() => { setRows(rows.filter((_, i) => i !== index)); setDirty(true); }} aria-label={`Remove ${row.name}`} className="text-text-muted hover:text-danger">
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {rows.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setRows([...rows, { id: crypto.randomUUID(), name: "", maxMarks: "10", weight: "0", scored: "" }]); setDirty(true); }} className={`${secondaryButton} py-1`}>
            Add row
          </button>
          <button type="button" onClick={save} disabled={!dirty} className={`${primaryButton} py-1`}>
            {dirty ? "Save marks" : "Saved"}
          </button>
          <span className="text-xs text-text-muted">Weights add up to {rows.reduce((sum, row) => sum + (Number(row.weight) || 0), 0)} / 100</span>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {/* What the saved marks mean */}
      {saved.length > 0 && soFar !== null && (
        <div className="mt-3 border-t border-ink pt-2">
          <p className="text-sm text-text-muted">
            {Math.round(soFar)}% on what&apos;s marked so far{left > 0 ? ` · ${left} marks still to come` : " · all marked"}.
          </p>
          {left > 0 && (
            <ul className="mt-1">
              {targets.map((band) => {
                const requirement = requirementFor(saved, band.minPercent);
                const text =
                  requirement.status === "secured" ? "already secured ✓" : requirement.status === "possible" ? `needs ${needText(requirement.percentOnRest)}` : "out of reach now";
                return (
                  <li key={band.grade}>
                    <HandNote tone={requirement.status === "impossible" ? "red" : requirement.status === "secured" ? "green" : "ink"} className="text-lg">
                      {band.grade} ({band.minPercent}%+): {text}
                    </HandNote>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
