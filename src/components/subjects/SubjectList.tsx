"use client";

import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import Link from "next/link";
import { useProfile, useSubjects } from "@/hooks/useStudyData";
import { useToday } from "@/hooks/useToday";
import { createSubject, formatDaysLeft, nextExam, sortSubjects } from "@/lib/subjects";
import { effectiveRule, summarize } from "@/lib/attendance";
import { allTopics, progress } from "@/lib/syllabus";
import { parseAttendanceRule } from "@/lib/profile";
import AttendanceMeter from "@/components/attendance/AttendanceMeter";
import SyllabusImport from "./SyllabusImport";
import { SubjectDot } from "@/components/ui/journal";

const inputClasses =
  "rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

export default function SubjectList() {
  const { subjects, loading, addSubject, updateSubject } = useSubjects();
  const { profile, loading: profileLoading } = useProfile();
  const today = useToday();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [faculty, setFaculty] = useState("");
  const [credits, setCredits] = useState("");
  const [rule, setRule] = useState("");
  const [error, setError] = useState("");

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim() === "") {
      setError("Enter a subject name.");
      return;
    }
    const creditsNumber = credits.trim() === "" ? null : Number(credits);
    if (creditsNumber !== null && (!Number.isInteger(creditsNumber) || creditsNumber < 0 || creditsNumber > 20)) {
      setError("Credits should be a whole number, e.g. 4.");
      return;
    }
    // Empty = use your general rule from Settings
    const minAttendance = rule.trim() === "" ? null : parseAttendanceRule(rule);
    if (rule.trim() !== "" && minAttendance === null) {
      setError("Attendance rule should be between 1 and 100.");
      return;
    }

    addSubject(createSubject({ name, code, faculty, credits: creditsNumber, minAttendance }));
    setName("");
    setCode("");
    setFaculty("");
    setCredits("");
    setRule("");
    setError("");
  }

  if (today === null || loading || profileLoading) {
    return <p className="text-sm text-text-muted">Loading your subjects…</p>;
  }

  return (
    <>
      {/* Two ways in: AI import (with review) or the manual form below */}
      <SyllabusImport subjects={subjects} addSubject={addSubject} updateSubject={updateSubject} />
      <form onSubmit={handleAdd} className="mb-6 rounded-card border border-border bg-surface p-4">
        <p className="kicker mb-3 border-b border-ink pb-1">Add a subject</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-6">
          <input value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder="Name, e.g. DBMS" aria-label="Subject name" className={`${inputClasses} sm:col-span-2`} />
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code, e.g. CSE204" aria-label="Subject code" className={inputClasses} />
          <input value={faculty} onChange={(e) => setFaculty(e.target.value)} placeholder="Faculty" aria-label="Faculty" className={inputClasses} />
          <input value={credits} onChange={(e) => setCredits(e.target.value)} placeholder="Credits" inputMode="numeric" aria-label="Credits" className={inputClasses} />
          <input value={rule} onChange={(e) => setRule(e.target.value)} placeholder={`Min % (${profile.attendanceRule})`} inputMode="decimal" aria-label="Minimum attendance for this subject" className={inputClasses} />
        </div>
        <div className="mt-2 flex items-center gap-3">
          <button type="submit" className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90">
            Add subject
          </button>
          <p className="text-xs text-text-muted">Leave &quot;Min %&quot; empty to use your rule from Settings ({profile.attendanceRule}%).</p>
        </div>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </form>

      {subjects.length === 0 ? (
        <div className="rounded-card border border-border bg-surface">
          <EmptyState>Add your subjects for this semester to track their syllabus and attendance.</EmptyState>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sortSubjects(subjects).map((subject) => {
            const summary = summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule));
            const topics = allTopics(subject.syllabus);
            const exam = nextExam(subject, today);
            return (
              <li key={subject.id}>
                <Link href={`/subjects/${subject.id}`} className="tilt-card block rounded-card border border-border border-t-4 border-t-margin bg-surface p-4 hover:border-accent">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-2xl leading-tight"><SubjectDot subjectId={subject.id} />{subject.name}</p>
                    <p className="text-xs text-text-muted">{[subject.code, subject.credits !== null ? `${subject.credits} credits` : ""].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="mt-3">
                    <AttendanceMeter summary={summary} />
                  </div>
                  <p className="mt-3 text-xs text-text-muted">
                    Syllabus: {topics.length === 0 ? "not added yet" : `${Math.round(progress(topics) * 100)}% of ${topics.length} topics`}
                    {exam && ` · ${exam.label} ${formatDaysLeft(exam.daysLeft)}`}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
