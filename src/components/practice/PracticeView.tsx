"use client";

import EmptyState from "@/components/ui/EmptyState";
import { celebrate } from "@/lib/celebrate";
import { useState } from "react";
import { usePractice, useSubjects } from "@/hooks/useStudyData";
import { useToday } from "@/hooks/useToday";
import { useLook } from "@/hooks/useLook";
import type { PracticeLog } from "@/lib/blocks";
import { parseOptionalNumber, practiceAccuracy, practiceStreak, practiceThisWeek } from "@/lib/blocks";
import { addDays, formatDayCount, formatDueLabel } from "@/lib/dates";
import SubjectSelect, { subjectName } from "@/components/ui/SubjectSelect";
import { cardClasses, inputClasses, primaryButton } from "@/components/ui/styles";
import DayBars from "@/components/stats/DayBars";

const RECENT_SHOWN = 20;

export default function PracticeView() {
  const { logs, loading, addLog, deleteLog } = usePractice();
  const { allSubjects: subjects } = useSubjects(); // every semester\'s, so older things keep their subject
  const today = useToday();
  const { field, skin } = useLook();

  const [kind, setKind] = useState("");
  const [date, setDate] = useState("");
  const [count, setCount] = useState("");
  const [correct, setCorrect] = useState("");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [level, setLevel] = useState("");
  const [error, setError] = useState("");

  if (today === null || loading) return <p className="text-sm text-text-muted">Loading practice…</p>;

  // Kinds: your field's first, then any you've typed before
  const kinds = [...new Set([...field.practiceKinds, ...logs.map((log) => log.kind)])];
  // Difficulty / kind levels from the field skin (Easy/Medium/Hard for engineering…)
  const levels = skin.practiceLevels;

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (today === null) return;
    const countNumber = parseOptionalNumber(count, 1, 1000);
    if (countNumber === null || countNumber === undefined || !Number.isInteger(countNumber)) {
      setError("How many did you do? Enter a whole number, e.g. 3.");
      return;
    }
    const correctNumber = parseOptionalNumber(correct, 0, countNumber);
    if (correctNumber === undefined || (correctNumber !== null && !Number.isInteger(correctNumber))) {
      setError(`"Right" must be a whole number from 0 to ${countNumber}.`);
      return;
    }
    const log: PracticeLog = {
      id: crypto.randomUUID(),
      kind: kind.trim() || kinds[0],
      ...(level ? { level } : {}), // left out entirely when not chosen (Firestore rejects undefined)
      date: date || today,
      count: countNumber,
      correct: correctNumber,
      subjectId,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    addLog(log);
    celebrate();
    setCount("");
    setCorrect("");
    setNote("");
    setError("");
  }

  const accuracy = practiceAccuracy(logs);
  // How many questions at each level (e.g. Easy 12 · Medium 7 · Hard 2)
  const levelCounts = levels.map((name) => ({ name, count: logs.filter((log) => log.level === name).reduce((sum, log) => sum + log.count, 0) }));
  // Last 14 days as bars (oldest → newest)
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const perDay = days.map((day) => ({
    day,
    value: logs.filter((log) => log.date === day).reduce((sum, log) => sum + log.count, 0),
  }));
  const recent = [...logs].sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));

  const tiles = [
    { label: "This week", value: String(practiceThisWeek(logs, today)) },
    { label: "Streak", value: formatDayCount(practiceStreak(logs, today)) },
    { label: "Accuracy", value: accuracy === null ? "—" : `${Math.round(accuracy * 100)}%` },
    { label: "All time", value: String(logs.reduce((sum, log) => sum + log.count, 0)) },
  ];

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="border-t-2 border-ink pt-2">
            <p className="text-sm text-text-muted">{tile.label}</p>
            <p className="mt-1 font-display text-5xl leading-none">{tile.value}</p>
          </div>
        ))}
      </div>

      {levels.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2 text-sm">
          {levelCounts.map((item, i) => (
            <span
              key={item.name}
              className="rounded-full border px-3 py-0.5"
              style={{ borderColor: `var(--field-${(i % 3) + 1})`, color: `var(--field-ink-${(i % 3) + 1})` }}
            >
              {item.name} <span className="font-display text-lg">{item.count}</span>
            </span>
          ))}
        </div>
      )}

      <form onSubmit={handleAdd} className={`${cardClasses} mb-4`}>
        <p className="kicker mb-3 border-b border-ink pb-1">Log practice</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          {/* <datalist> = suggestions for a text box: pick one or type your own */}
          <input value={kind} onChange={(e) => setKind(e.target.value)} list="practice-kinds" placeholder={kinds[0]} aria-label="Kind" className={`${inputClasses} col-span-2`} />
          <datalist id="practice-kinds">
            {kinds.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          <input value={count} onChange={(e) => { setCount(e.target.value); setError(""); }} inputMode="numeric" placeholder="How many" aria-label="How many" className={inputClasses} />
          <input value={correct} onChange={(e) => { setCorrect(e.target.value); setError(""); }} inputMode="numeric" placeholder="Right (optional)" aria-label="How many right" className={inputClasses} />
          {levels.length > 0 && (
            <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Level" className={`${inputClasses} col-span-2 sm:col-span-1`}>
              <option value="">Level…</option>
              {levels.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          )}
          <input type="date" value={date || today} max={today} onChange={(e) => setDate(e.target.value)} aria-label="Date" className={`${inputClasses} col-span-2`} />
          <div className="col-span-2 sm:col-span-3">
            <SubjectSelect subjects={subjects} value={subjectId} onChange={setSubjectId} />
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note, e.g. topics or source" aria-label="Note" className={`${inputClasses} col-span-2 sm:col-span-3`} />
        </div>
        <button type="submit" className={`${primaryButton} mt-2`}>
          Log it
        </button>
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      </form>

      <section className={`${cardClasses} mb-4`}>
        <p className="kicker mb-3 border-b border-ink pb-1">Last 14 days</p>
        <DayBars data={perDay} today={today} unit="done" />
      </section>

      <section className={cardClasses}>
        <p className="kicker mb-3 border-b border-ink pb-1">Recent</p>
        {recent.length === 0 ? (
          <EmptyState>Log your first practice above.</EmptyState>
        ) : (
          <ul>
            {recent.slice(0, RECENT_SHOWN).map((log) => (
              <li key={log.id} className="flex items-center gap-3 border-b border-border py-2 text-sm last:border-b-0">
                <span className="w-20 shrink-0 text-xs text-text-muted">{formatDueLabel(log.date, today)}</span>
                <span className="min-w-0 flex-1 truncate">
                  {log.count} {log.kind.toLowerCase()}
                  {log.level && <span className="text-text-muted"> · {log.level}</span>}
                  {log.correct !== null && <span className="text-text-muted"> · {log.correct} right</span>}
                  {log.subjectId && <span className="text-text-muted"> · {subjectName(subjects, log.subjectId)}</span>}
                  {log.note && <span className="text-text-muted"> · {log.note}</span>}
                </span>
                <button type="button" onClick={() => deleteLog(log.id)} aria-label="Delete this log" className="text-xs text-text-muted hover:text-danger">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
