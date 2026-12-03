"use client";

import { useState } from "react";
import { useChainedEdits } from "@/hooks/useChainedEdits";
import type { Subject } from "@/lib/subjects";
import { formatDaysLeft } from "@/lib/subjects";
import { daysBetween, formatDueLabel } from "@/lib/dates";
import { parseAttendanceRule } from "@/lib/profile";

type SubjectDetailsProps = {
  subject: Subject;
  profileRule: number;
  today: string;
  onUpdate: (changes: Partial<Subject>) => void;
  onDelete: () => void;
};

const inputClasses =
  "w-full rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

export default function SubjectDetails({ subject, profileRule, today, onUpdate, onDelete }: SubjectDetailsProps) {
  const [name, setName] = useState(subject.name);
  const [code, setCode] = useState(subject.code);
  const [faculty, setFaculty] = useState(subject.faculty);
  const [credits, setCredits] = useState(subject.credits === null ? "" : String(subject.credits));
  const [rule, setRule] = useState(subject.minAttendance === null ? "" : String(subject.minAttendance));
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const [examLabel, setExamLabel] = useState("");
  const [examDate, setExamDate] = useState("");
  const chainExams = useChainedEdits(subject.examDates); // quick add/remove clicks build on each other

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "") {
      setMessage({ kind: "error", text: "The subject needs a name." });
      return;
    }
    const creditsNumber = credits.trim() === "" ? null : Number(credits);
    if (creditsNumber !== null && (!Number.isInteger(creditsNumber) || creditsNumber < 0 || creditsNumber > 20)) {
      setMessage({ kind: "error", text: "Credits should be a whole number, e.g. 4." });
      return;
    }
    const minAttendance = rule.trim() === "" ? null : parseAttendanceRule(rule);
    if (rule.trim() !== "" && minAttendance === null) {
      setMessage({ kind: "error", text: "Minimum attendance should be between 1 and 100, or empty." });
      return;
    }
    // Only these fields — never the attendance counters
    onUpdate({ name: name.trim(), code: code.trim(), faculty: faculty.trim(), credits: creditsNumber, minAttendance });
    setMessage({ kind: "ok", text: "Saved" });
  }

  function handleAddExam(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (examLabel.trim() === "" || examDate === "") return;
    onUpdate({ examDates: chainExams((current) => [...current, { id: crypto.randomUUID(), label: examLabel.trim(), date: examDate }]) });
    setExamLabel("");
    setExamDate("");
  }

  const exams = [...subject.examDates].sort((a, b) => (a.date < b.date ? -1 : 1));

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSave} className="rounded-card border border-border bg-surface p-4">
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-text-muted">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Code
            <input value={code} onChange={(e) => setCode(e.target.value)} className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Faculty
            <input value={faculty} onChange={(e) => setFaculty(e.target.value)} className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Credits
            <input value={credits} onChange={(e) => setCredits(e.target.value)} inputMode="numeric" className={inputClasses} />
          </label>
          <label className="flex flex-col gap-1 text-text-muted">
            Minimum attendance for this subject (%)
            <input value={rule} onChange={(e) => setRule(e.target.value)} placeholder={`Empty = your rule (${profileRule}%)`} inputMode="decimal" className={inputClasses} />
          </label>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button type="submit" className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90">
            Save changes
          </button>
          {message && <p className={`text-sm ${message.kind === "ok" ? "text-success" : "text-danger"}`}>{message.text}</p>}
        </div>
      </form>

      <div className="rounded-card border border-border bg-surface p-4">
        <p className="kicker mb-3 border-b border-ink pb-1">Exams</p>
        {exams.length > 0 && (
          <ul className="mb-3">
            {exams.map((exam) => {
              const days = daysBetween(today, exam.date);
              return (
                <li key={exam.id} className="flex items-center justify-between border-b border-border py-2 text-sm last:border-b-0">
                  <span>
                    {exam.label} · {formatDueLabel(exam.date, today)}
                    <span className="ml-2 text-xs text-text-muted">{days >= 0 ? formatDaysLeft(days) : "done"}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdate({ examDates: chainExams((current) => current.filter((e) => e.id !== exam.id)) })}
                    className="text-xs text-text-muted hover:text-danger"
                  >
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <form onSubmit={handleAddExam} className="flex flex-wrap gap-2">
          <input value={examLabel} onChange={(e) => setExamLabel(e.target.value)} placeholder="Mid-sem, End-sem…" aria-label="Exam name" className={`${inputClasses} w-auto flex-1`} />
          <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} aria-label="Exam date" className={`${inputClasses} w-auto`} />
          <button type="submit" className="text-sm text-accent">
            Add exam
          </button>
        </form>
      </div>

      <button
        type="button"
        onClick={() => {
          if (window.confirm(`Delete "${subject.name}" with its syllabus, attendance and timetable slots? You can get it back from the Trash for 30 days.`)) onDelete();
        }}
        className="self-start text-sm text-text-muted hover:text-danger"
      >
        Delete subject
      </button>
    </div>
  );
}
