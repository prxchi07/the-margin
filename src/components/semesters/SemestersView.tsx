"use client";

import { useState } from "react";
import Link from "next/link";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useGradeSettings, useProfile, useSemesters, useSubjects } from "@/hooks/useStudyData";
import { useSemesterActions } from "@/hooks/useSemesterActions";
import { effectiveRule, formatPercent, summarize } from "@/lib/attendance";
import { formatGpa } from "@/lib/grades";
import { FIRST_SEMESTER, nameOf, semesterOf } from "@/lib/semesters";
import { allTopics, progress } from "@/lib/syllabus";
import { sortSubjects } from "@/lib/subjects";
import EmptyState from "@/components/ui/EmptyState";
import { cardClasses, primaryButton } from "@/components/ui/styles";
import NewSemesterFlow from "./NewSemesterFlow";

/** The current semester, a way to start the next one, and every earlier one (nothing is ever deleted). */
export default function SemestersView() {
  const { allSubjects, loading } = useSubjects();
  const { semesters } = useSemesters();
  const { profile } = useProfile();
  const { gradeSettings } = useGradeSettings();
  const { allDecks } = useFlashcards();
  const { reopen, unarchive, archivedTasks } = useSemesterActions();
  const [starting, setStarting] = useState(false);
  const [message, setMessage] = useState("");
  if (loading) return <p className="text-sm text-text-muted">Opening the archive…</p>;

  // Every semester that has subjects or is in the list, newest first
  const ids = [...new Set([...semesters.list.map((s) => s.id), ...allSubjects.map(semesterOf)])];
  const started = (id: string) => semesters.list.find((s) => s.id === id)?.startedAt ?? (id === FIRST_SEMESTER ? "" : "9");
  const past = ids.filter((id) => id !== semesters.current).sort((a, b) => (started(a) < started(b) ? 1 : -1));
  const current = allSubjects.filter((s) => semesterOf(s) === semesters.current);

  return (
    <div className="flex flex-col gap-5">
      {message && <p className="font-hand text-2xl text-success" role="status">{message}</p>}
      {starting ? (
        <NewSemesterFlow onDone={() => { setStarting(false); setMessage("New semester started. Add its subjects: import a syllabus, or add them by hand."); }} />
      ) : (
        <section className={`${cardClasses} p-5`}>
          <p className="kicker">Now</p>
          <h2 className="font-display text-3xl">{nameOf(semesters, semesters.current)}</h2>
          <p className="mt-1 text-sm text-text-muted">{current.length} subjects. When it&apos;s over, start the next one: this one is put away, not deleted.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setStarting(true); setMessage(""); }} className={primaryButton}>Start a new semester</button>
            {current.length === 0 && <Link href="/subjects" className="self-center text-sm text-accent">Add this semester&apos;s subjects →</Link>}
          </div>
        </section>
      )}

      {past.length === 0 ? (
        <div className={cardClasses}><EmptyState first={false}>Earlier semesters appear here once you start a new one.</EmptyState></div>
      ) : (
        past.map((id) => {
          const subjects = sortSubjects(allSubjects.filter((s) => semesterOf(s) === id));
          const result = (gradeSettings.pastSemesters ?? []).find((s) => s.id === id);
          return (
            <section key={id} className={cardClasses}>
              <div className="mb-2 flex flex-wrap items-baseline gap-x-3 border-b border-ink pb-1">
                <h2 className="font-display text-2xl">{nameOf(semesters, id)}</h2>
                {result && <span className="text-sm">SGPA <strong>{formatGpa(result.sgpa)}</strong> · {result.credits} credits</span>}
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Go back to "${nameOf(semesters, id)}"? Its subjects become current again and "${nameOf(semesters, semesters.current)}" is put away. Its SGPA is taken out of your CGPA until you end it again.`))
                      void reopen(id).then(() => setMessage(`Back in ${nameOf(semesters, id)}.`));
                  }}
                  className="ml-auto text-xs text-text-muted hover:text-accent"
                >
                  Reopen
                </button>
              </div>
              <ul className="text-sm">
                {subjects.map((subject) => {
                  const summary = summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule));
                  const topics = allTopics(subject.syllabus);
                  return (
                    <li key={subject.id} className="border-b border-rule py-1.5 last:border-b-0">
                      <Link href={`/subjects/${subject.id}`} className="flex flex-wrap gap-x-3 hover:text-accent">
                        <span className="min-w-0 flex-1 truncate">{subject.name}</span>
                        <span className="text-xs text-text-muted">attendance {formatPercent(summary.percent)} · syllabus {topics.length ? `${Math.round(progress(topics) * 100)}%` : "–"}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {[...archivedTasks.filter((t) => t.archivedIn === id).map((t) => ({ kind: "tasks" as const, id: t.id, name: `Task: ${t.title}` })), ...allDecks.filter((d) => d.archivedIn === id).map((d) => ({ kind: "decks" as const, id: d.id, name: `Deck: ${d.name}` }))].map((thing) => (
                <p key={thing.id} className="flex gap-3 py-1 text-sm text-text-muted">
                  <span className="flex-1 truncate">{thing.name}</span>
                  <button type="button" onClick={() => void unarchive(thing.kind, thing.id)} className="text-xs text-accent">Bring back</button>
                </p>
              ))}
            </section>
          );
        })
      )}
    </div>
  );
}
