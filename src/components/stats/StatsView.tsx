"use client";

import { useState } from "react";
import { useAttendanceRecords, useFocusSessions, usePractice, useProfile, useSubjects } from "@/hooks/useStudyData";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useToday } from "@/hooks/useToday";
import type { StatsRange } from "@/lib/stats";
import { bestStreak, focusBySubject, focusPerDay, focusStreak, lastDays, reviewTotals, statsRangeDays, statsRangeLabels } from "@/lib/stats";
import { formatMinutes } from "@/lib/timer";
import { formatDayCount } from "@/lib/dates";
import { effectiveRule, formatPercent, levelStyles, summarize } from "@/lib/attendance";
import { allTopics, progress } from "@/lib/syllabus";
import { sortSubjects } from "@/lib/subjects";
import { cardClasses, chipClasses } from "@/components/ui/styles";
import DayBars from "./DayBars";

const ranges = Object.keys(statsRangeDays) as StatsRange[];

/*
  Stats: everything is calculated from data the other pages already save,
  for the chosen period (last 7 / 30 / 120 days).
*/
export default function StatsView() {
  const { sessions, loading: sessionsLoading } = useFocusSessions();
  const { reviewDays, cards, loading: cardsLoading } = useFlashcards();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const { records } = useAttendanceRecords();
  const { logs } = usePractice();
  const { profile } = useProfile();
  const today = useToday();
  const [range, setRange] = useState<StatsRange>("week");

  if (today === null || sessionsLoading || cardsLoading || subjectsLoading) {
    return <p className="text-sm text-text-muted">Crunching numbers…</p>;
  }

  const days = lastDays(today, statsRangeDays[range]);
  const from = days[0];
  const focusDays = focusPerDay(sessions, days);
  const focusTotal = focusDays.reduce((sum, day) => sum + day.value, 0);
  const daysStudied = focusDays.filter((day) => day.value > 0).length;
  const bySubject = focusBySubject(sessions, from, today);
  const biggestSubject = Math.max(1, ...bySubject.map((row) => row.minutes));
  const reviews = reviewTotals(reviewDays, from, today);
  const practiceDone = logs.filter((log) => log.date >= from).reduce((sum, log) => sum + log.count, 0);
  const recordsInRange = records.filter((record) => record.date >= from && record.date <= today);

  const tiles = [
    { label: "Focus", value: formatMinutes(focusTotal), detail: `${daysStudied} of ${days.length} days` },
    { label: "Streak", value: formatDayCount(focusStreak(sessions, today)), detail: `best ${bestStreak(sessions.map((s) => s.dateKey))}` },
    {
      label: "Card reviews",
      value: String(reviews.reviews),
      detail: reviews.accuracy === null ? `${cards.length} cards in total` : `${Math.round(reviews.accuracy * 100)}% remembered`,
    },
    { label: "Practice", value: String(practiceDone), detail: "questions done" },
  ];

  return (
    <>
      <div className="mb-4 flex gap-1" role="group" aria-label="Period">
        {ranges.map((r) => (
          <button key={r} type="button" onClick={() => setRange(r)} aria-pressed={range === r} className={chipClasses(range === r)}>
            {statsRangeLabels[r]}
          </button>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="border-t-2 border-ink pt-2">
            <p className="text-sm text-text-muted">{tile.label}</p>
            <p className="mt-1 font-display text-5xl leading-none">{tile.value}</p>
            <p className="mt-1 text-xs text-text-muted">{tile.detail}</p>
          </div>
        ))}
      </div>

      <section className={`${cardClasses} mb-4`}>
        <h2 className="kicker mb-3 border-b border-ink pb-1">Focus per day</h2>
        <DayBars data={focusDays} today={today} unit="focused" format={formatMinutes} />
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className={cardClasses}>
          <h2 className="kicker mb-3 border-b border-ink pb-1">Time by subject</h2>
          {bySubject.length === 0 ? (
            <p className="text-sm text-text-muted">No focus sessions in this period.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {bySubject.map((row) => (
                <li key={row.subject} className="text-sm">
                  <div className="flex justify-between">
                    <span className="truncate">{row.subject}</span>
                    <span className="text-text-muted">{formatMinutes(row.minutes)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-surface-muted">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(row.minutes / biggestSubject) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={cardClasses}>
          <h2 className="kicker mb-3 border-b border-ink pb-1">Subjects</h2>
          {subjects.length === 0 ? (
            <p className="text-sm text-text-muted">Add subjects to see attendance and syllabus progress.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-text-muted">
                  <th className="pb-1 font-normal">Subject</th>
                  <th className="pb-1 font-normal">Attendance</th>
                  <th className="pb-1 font-normal">This period</th>
                  <th className="pb-1 text-right font-normal">Syllabus</th>
                </tr>
              </thead>
              <tbody>
                {sortSubjects(subjects).map((subject) => {
                  const summary = summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule));
                  const periodRecords = recordsInRange.filter((record) => record.subjectId === subject.id);
                  const present = periodRecords.filter((record) => record.status === "present").length;
                  const held = periodRecords.filter((record) => record.status !== "cancelled").length;
                  const topics = allTopics(subject.syllabus);
                  return (
                    <tr key={subject.id} className="border-t border-border">
                      <td className="max-w-32 truncate py-1.5">{subject.name}</td>
                      <td className={`py-1.5 ${levelStyles[summary.level].text}`}>{formatPercent(summary.percent)}</td>
                      <td className="py-1.5 text-text-muted">{held === 0 ? "—" : `${present}/${held}`}</td>
                      <td className="py-1.5 text-right text-text-muted">{topics.length === 0 ? "—" : `${Math.round(progress(topics) * 100)}%`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
