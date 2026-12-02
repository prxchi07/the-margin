"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useBoard, useCalendarSettings, useSubjects, useTasks, useTimetable } from "@/hooks/useStudyData";
import { useChainedEdits } from "@/hooks/useChainedEdits";
import { useToday } from "@/hooks/useToday";
import { buildPlan, monthGrid, planFor } from "@/lib/planner";
import type { Subject } from "@/lib/subjects";
import { toggleTopic } from "@/lib/syllabus";
import { slotsOnDate } from "@/lib/timetable";
import { formatDueLabel } from "@/lib/dates";
import { formatLongDate } from "@/lib/stats";
import { Column, HandNote, Kicker, SubjectDot } from "@/components/ui/journal";
import { cardClasses, inputClasses, secondaryButton } from "@/components/ui/styles";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type DayEvent = { kind: "exam" | "task" | "board" | "holiday"; label: string; href: string };

/*
  Calendar: one month at a glance (exams, deadlines, holidays, revision) and
  the revision plan built from your exam dates and unfinished topics.
*/
export default function CalendarView() {
  const { subjects, loading, updateSubject } = useSubjects();
  const { tasks } = useTasks();
  const { items: boardItems } = useBoard();
  const { slots } = useTimetable();
  const { calendar, updateCalendar } = useCalendarSettings();
  const today = useToday();
  const editSubjects = useChainedEdits(subjects); // quick ticks build on each other (see the hook)

  const [shown, setShown] = useState<{ year: number; month: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayLabel, setHolidayLabel] = useState("");

  if (today === null || loading) return <p className="font-hand text-2xl text-text-muted">Turning the pages…</p>;

  const year = shown?.year ?? Number(today.slice(0, 4));
  const month = shown?.month ?? Number(today.slice(5, 7));
  const day = selected ?? today;
  const holidays = calendar.holidays ?? [];
  const perDay = calendar.planPerDay || 4;
  const plan = buildPlan(subjects, today, perDay);

  /** Everything happening on one date. */
  function eventsOn(date: string): DayEvent[] {
    const events: DayEvent[] = [];
    for (const holiday of holidays) if (holiday.date === date) events.push({ kind: "holiday", label: holiday.label, href: "/calendar" });
    for (const subject of subjects)
      for (const exam of subject.examDates) if (exam.date === date) events.push({ kind: "exam", label: `${subject.name} ${exam.label.toLowerCase()}`, href: `/subjects/${subject.id}` });
    for (const task of tasks) if (!task.done && task.dueDate === date) events.push({ kind: "task", label: task.title, href: "/tasks" });
    for (const item of boardItems) if (item.status !== "done" && item.dueDate === date) events.push({ kind: "board", label: item.title, href: "/board" });
    return events;
  }

  function moveMonth(step: number) {
    const index = year * 12 + (month - 1) + step;
    setShown({ year: Math.floor(index / 12), month: (index % 12) + 1 });
  }

  function toggleDone(subjectId: string, unitId: string, topicId: string) {
    const next = editSubjects((current: Subject[]) =>
      current.map((s) => (s.id === subjectId ? { ...s, syllabus: toggleTopic(s.syllabus, unitId, topicId) } : s)),
    );
    const changed = next.find((s) => s.id === subjectId);
    if (changed) updateSubject(subjectId, { syllabus: changed.syllabus }); // only the syllabus field is written
  }

  function addHoliday(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!holidayDate) return;
    updateCalendar({ holidays: [...holidays, { id: crypto.randomUUID(), date: holidayDate, label: holidayLabel.trim() || "Holiday" }].sort((a, b) => (a.date < b.date ? -1 : 1)) });
    setHolidayDate("");
    setHolidayLabel("");
  }

  const kindStyle: Record<DayEvent["kind"], string> = {
    exam: "text-danger font-medium",
    task: "text-text",
    board: "text-accent",
    holiday: "text-success italic",
  };
  const selectedEvents = eventsOn(day);
  const selectedPlan = planFor(plan, day);
  const classes = slotsOnDate(slots, day).filter((slot) => subjects.some((s) => s.id === slot.subjectId)).length;

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div>
        {/* ---------- month grid ---------- */}
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-3xl">
            {MONTHS[month - 1]} <span className="text-text-muted">{year}</span>
          </h2>
          <div className="flex gap-1">
            <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month" className={`${secondaryButton} px-2 py-1`}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => { setShown(null); setSelected(today); }} className={`${secondaryButton} py-1`}>
              Today
            </button>
            <button type="button" onClick={() => moveMonth(1)} aria-label="Next month" className={`${secondaryButton} px-2 py-1`}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-l border-t border-border bg-surface">
          {WEEKDAYS.map((name) => (
            <div key={name} className="kicker border-b border-r border-border px-1 py-1 text-center">
              {name}
            </div>
          ))}
          {monthGrid(year, month).flat().map((date, index) => {
            if (date === null) return <div key={`empty-${index}`} className="min-h-20 border-b border-r border-border bg-surface-muted/40" />;
            const events = eventsOn(date);
            const dayPlan = planFor(plan, date);
            const isToday = date === today;
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                aria-label={`${formatLongDate(date)}: ${events.length} events${dayPlan ? `, ${dayPlan.topics.length} topics planned` : ""}`}
                aria-pressed={date === day}
                className={`flex min-h-20 flex-col items-stretch border-b border-r border-border p-1 text-left align-top hover:bg-surface-muted ${date === day ? "bg-accent-soft" : ""}`}
              >
                <span className={`self-start px-1 text-sm ${isToday ? "highlight font-medium" : ""}`}>{Number(date.slice(8))}</span>
                {events.slice(0, 2).map((event, i) => (
                  <span key={i} className={`truncate px-1 text-[11px] leading-tight ${kindStyle[event.kind]}`}>
                    {event.label}
                  </span>
                ))}
                {events.length > 2 && <span className="px-1 text-[11px] text-text-muted">+{events.length - 2} more</span>}
                {dayPlan && dayPlan.topics.length > 0 && <span className="mt-auto px-1 font-hand text-sm leading-none text-accent">{dayPlan.topics.length} to revise</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-text-muted">
          <span className="text-danger">Exams</span> · tasks · <span className="text-accent">board</span> · <span className="italic text-success">holidays</span> ·{" "}
          <span className="font-hand text-sm text-accent">revision plan</span>
        </p>
      </div>

      {/* ---------- the selected day ---------- */}
      <aside className="flex flex-col gap-6 xl:border-l xl:border-ink xl:pl-7">
        <Column kicker={day === today ? "Today" : formatDueLabel(day, today)}>
          <p className="font-display text-2xl">{formatLongDate(day)}</p>
          {classes > 0 && <p className="text-sm text-text-muted">{classes} {classes === 1 ? "class" : "classes"} in your timetable</p>}
          {selectedEvents.length === 0 && !selectedPlan && <p className="mt-2 text-sm text-text-muted">Nothing on this day.</p>}
          <ul className="mt-2">
            {selectedEvents.map((event, i) => (
              <li key={i} className="border-b border-rule py-1.5 text-sm">
                <Link href={event.href} className={`hover:underline ${kindStyle[event.kind]}`}>
                  <span className="kicker mr-2">{event.kind}</span>
                  {event.label}
                </Link>
              </li>
            ))}
          </ul>
          {selectedPlan && (
            <div className="mt-3">
              <Kicker>Revision plan</Kicker>
              {selectedPlan.revise.map((item) => (
                <HandNote key={item.subjectId} tone="red" className="text-lg">
                  revise all of {item.subjectName} — {item.examLabel.toLowerCase()} tomorrow
                </HandNote>
              ))}
              <ul className="ruled mt-1">
                {selectedPlan.topics.map((topic) => (
                  <li key={topic.topicId} className="flex h-8 items-end gap-2 pb-1 text-sm">
                    <input type="checkbox" checked={false} onChange={() => toggleDone(topic.subjectId, topic.unitId, topic.topicId)} aria-label={`Mark "${topic.title}" done`} className="mb-0.5 h-4 w-4 accent-accent" />
                    <span className="min-w-0 flex-1 truncate">{topic.title}</span>
                    <span className="kicker shrink-0"><SubjectDot subjectId={topic.subjectId} />{topic.subjectName.split(" ").map((word) => word[0]).join("")}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Column>

        <Column kicker="How the plan works">
          {plan.examCount === 0 ? (
            <p className="text-sm text-text-muted">
              Add exam dates and syllabus topics on the <Link href="/subjects" className="text-accent">Subjects page</Link> and a revision plan appears here.
            </p>
          ) : (
            <>
              <p className="text-sm text-text-muted">
                Your unfinished topics are spread over the days before {plan.examCount} {plan.examCount === 1 ? "exam" : "exams"}, most urgent first; the day before each exam is for revising. Tick a topic and the plan re-flows.
              </p>
              <label className="mt-2 flex items-center gap-2 text-sm">
                Topics per day
                <select value={perDay} onChange={(e) => updateCalendar({ planPerDay: Number(e.target.value) })} className={`${inputClasses} w-20 py-1`}>
                  {[2, 3, 4, 5, 6, 8].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              {plan.unscheduled.length > 0 && (
                <HandNote tone="red" className="mt-2 text-lg">
                  {plan.unscheduled.length} topics don&apos;t fit at {perDay} a day — raise the number or start earlier
                </HandNote>
              )}
            </>
          )}
        </Column>

        <Column kicker="Holidays">
          <ul>
            {holidays.map((holiday) => (
              <li key={holiday.id} className="flex justify-between border-b border-rule py-1 text-sm">
                <span>
                  <span className="italic text-success">{holiday.label}</span> <span className="text-text-muted">· {formatLongDate(holiday.date)}</span>
                </span>
                <button type="button" onClick={() => updateCalendar({ holidays: holidays.filter((h) => h.id !== holiday.id) })} aria-label={`Remove ${holiday.label}`} className="text-text-muted hover:text-danger">
                  ×
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={addHoliday} className={`${cardClasses} mt-2 grid grid-cols-[1fr_1.4fr_auto] gap-2 p-2`}>
            <input type="date" value={holidayDate} onChange={(e) => setHolidayDate(e.target.value)} aria-label="Holiday date" className={`${inputClasses} py-1`} />
            <input value={holidayLabel} onChange={(e) => setHolidayLabel(e.target.value)} placeholder="Diwali break" aria-label="Holiday name" className={`${inputClasses} py-1`} />
            <button type="submit" className={`${secondaryButton} py-1`}>
              Add
            </button>
          </form>
        </Column>
      </aside>
    </div>
  );
}
