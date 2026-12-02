"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAttendanceRecords, useFocusSessions, usePractice, useTasks } from "@/hooks/useStudyData";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useToday } from "@/hooks/useToday";
import { addDays } from "@/lib/dates";
import { formatLongDate } from "@/lib/stats";
import { formatMinutes } from "@/lib/timer";
import { weekStart, weeklyReport } from "@/lib/weekly";
import { BigFigure, HandNote, Kicker } from "@/components/ui/journal";
import { secondaryButton } from "@/components/ui/styles";
import DayBars from "@/components/stats/DayBars";

/*
  The weekend edition: one week of study as a newspaper page, with a
  headline written from the numbers. Arrows step back through past weeks.
*/
export default function WeeklyView() {
  const { sessions, loading } = useFocusSessions();
  const { tasks } = useTasks();
  const { reviewDays } = useFlashcards();
  const { records } = useAttendanceRecords();
  const { logs } = usePractice();
  const today = useToday();
  const [weeksBack, setWeeksBack] = useState(0);

  if (today === null || loading) return <p className="font-hand text-2xl text-text-muted">Collecting the week…</p>;

  const start = addDays(weekStart(today), -7 * weeksBack);
  const report = weeklyReport(start, { sessions, tasks, reviewDays, records, practice: logs });
  const attendance = report.classesHeld === 0 ? "—" : `${Math.floor((report.classesAttended / report.classesHeld) * 100)}%`;

  return (
    <article>
      <div className="mb-4 flex items-center justify-between gap-2 border-b-[3px] border-double border-ink pb-2">
        <p className="kicker">
          Week of {formatLongDate(report.start)} – {formatLongDate(report.end)}
        </p>
        <div className="flex gap-1">
          <button type="button" onClick={() => setWeeksBack(weeksBack + 1)} aria-label="Previous week" className={`${secondaryButton} px-2 py-1`}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setWeeksBack(Math.max(0, weeksBack - 1))} disabled={weeksBack === 0} aria-label="Next week" className={`${secondaryButton} px-2 py-1`}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <Kicker className="text-accent">{weeksBack === 0 ? "This week" : `${weeksBack} ${weeksBack === 1 ? "week" : "weeks"} ago`}</Kicker>
      <h2 className="mb-6 font-display text-5xl leading-[1.05]">{report.headline}</h2>

      <div className="mb-8 grid grid-cols-2 gap-6 lg:grid-cols-4">
        <div className="border-t-2 border-ink pt-2">
          <BigFigure label="Focus" value={formatMinutes(report.focusMinutes)} note={report.bestDay ? `best: ${formatLongDate(report.bestDay.day).split(",")[0]}` : "no sessions"} />
        </div>
        <div className="border-t-2 border-ink pt-2">
          <BigFigure label="Tasks done" value={String(report.tasksDone)} />
        </div>
        <div className="border-t-2 border-ink pt-2">
          <BigFigure label="Cards reviewed" value={String(report.reviews)} note={report.reviews ? `${Math.round((report.remembered / report.reviews) * 100)}% remembered` : undefined} />
        </div>
        <div className="border-t-2 border-ink pt-2">
          <BigFigure label="Attendance" value={attendance} note={report.classesHeld ? `${report.classesAttended} of ${report.classesHeld} classes` : "none marked"} />
        </div>
      </div>

      <Kicker className="mb-2 border-b border-ink pb-1">Focus, day by day</Kicker>
      <DayBars data={report.focusByDay.map((d) => ({ day: d.day, value: d.minutes }))} today={today} unit="focused" format={formatMinutes} />

      <HandNote className="mt-6 -rotate-1">
        {report.focusMinutes === 0
          ? "→ next week: one 25-minute session a day is enough to start a streak"
          : report.practiceDone > 0
            ? `→ plus ${report.practiceDone} practice questions. Keep it going!`
            : "→ next week: add a little practice to the mix"}
      </HandNote>
    </article>
  );
}
