"use client";

import Link from "next/link";
import { useFocusSessions, useSubjects, useTasks, useTimetable } from "@/hooks/useStudyData";
import { attendanceAdvice, effectiveRule, formatPercent, summarize } from "@/lib/attendance";
import { slotsOnDate } from "@/lib/timetable";
import { useFlashcards } from "@/hooks/useFlashcards";
import { useToday } from "@/hooks/useToday";
import type { Task } from "@/lib/tasks";
import { formatMinutes } from "@/lib/timer";
import { completeTask, isOverdue, matchesFilter, sortTasks } from "@/lib/tasks";
import { isDue } from "@/lib/flashcards";
import { focusMinutesOn, focusStreak, formatLongDate } from "@/lib/stats";
import { formatDueLabel } from "@/lib/dates";
import { useBoard, useProfile, useReadings } from "@/hooks/useStudyData";
import { boardDueSoon } from "@/lib/blocks";
import { firstName } from "@/lib/profile";
import { fieldProfiles } from "@/config/fields";

const MAX_TASKS_SHOWN = 5;

export default function Dashboard() {
  // The dashboard only READS the same saved data the other pages write
  // (plus ticking off tasks), so it's always in sync with them.
  const { tasks, loading: tasksLoading, saveTask } = useTasks();
  const { sessions, loading: sessionsLoading } = useFocusSessions();
  const { decks, cards, loading: cardsLoading } = useFlashcards();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const { slots } = useTimetable();
  const { items: boardItems } = useBoard();
  const { readings } = useReadings();
  const { profile } = useProfile();
  const field = fieldProfiles[profile.field] ?? fieldProfiles.other; // ?? guards against an unknown saved value
  const today = useToday();

  if (today === null || tasksLoading || sessionsLoading || cardsLoading || subjectsLoading) {
    return <p className="text-sm text-text-muted">Loading your day…</p>;
  }

  const todaysTasks = sortTasks(tasks.filter((task) => matchesFilter(task, "today", today)));
  const overdueCount = todaysTasks.filter((task) => isOverdue(task, today)).length;
  const minutesToday = focusMinutesOn(sessions, today);
  const sessionsToday = sessions.filter((session) => session.dateKey === today).length;
  const streak = focusStreak(sessions, today);
  const cardsDue = cards.filter((card) => isDue(card, today)).length;
  const decksWithDueCards = decks
    .map((deck) => ({ deck, due: cards.filter((card) => card.deckId === deck.id && isDue(card, today)).length }))
    .filter(({ due }) => due > 0);

  // Subjects below or right at their attendance minimum, worst first
  const attendanceWarnings = subjects
    .map((subject) => ({
      subject,
      summary: summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule)),
    }))
    .filter(({ summary }) => summary.level === "low" || summary.level === "edge")
    .sort((a, b) => (a.summary.level === "low" ? 0 : 1) - (b.summary.level === "low" ? 0 : 1)); // "low" before "edge"
  const dueSoon = boardDueSoon(boardItems, today, 7).slice(0, 4);
  const currentReadings = readings.filter((reading) => reading.status === "reading").slice(0, 3);
  const classesToday = slotsOnDate(slots, today).filter((slot) => subjects.some((s) => s.id === slot.subjectId)).length;

  // An arrow function created AFTER the null check: TypeScript knows "today" is a
  // string here. (A normal `function` is "hoisted" to the top, so it wouldn't know.)
  const toggleTask = (task: Task) => {
    saveTask(completeTask(task, today));
  };

  const stats = [
    {
      label: "Tasks for today",
      value: String(todaysTasks.length),
      detail: overdueCount > 0 ? `${overdueCount} overdue` : "none overdue",
      warn: overdueCount > 0,
      href: "/tasks",
    },
    {
      label: "Focus today",
      value: formatMinutes(minutesToday),
      detail: `${sessionsToday} ${sessionsToday === 1 ? "session" : "sessions"}`,
      warn: false,
      href: "/focus",
    },
    {
      label: "Cards due",
      value: String(cardsDue),
      detail: decksWithDueCards.length > 0 ? `in ${decksWithDueCards.length} ${decksWithDueCards.length === 1 ? "deck" : "decks"}` : "all caught up",
      warn: false,
      href: "/flashcards",
    },
    {
      label: "Study streak",
      value: `${streak} ${streak === 1 ? "day" : "days"}`,
      detail: minutesToday > 0 ? "studied today" : streak > 0 ? "study today to keep it" : "start one today",
      warn: false,
      href: "/focus",
    },
  ];

  return (
    <>
      <p className="-mt-4 mb-6 text-sm text-text-muted">
        {profile.name ? `Hi ${firstName(profile.name)} · ` : ""}
        {formatLongDate(today)}
        {profile.course ? ` · ${profile.course}` : ""}
      </p>

      {/* Stat tiles: each one links to its page */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="rounded-control bg-surface-muted p-4 hover:ring-1 hover:ring-border">
            <p className="text-sm text-text-muted">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
            <p className={`mt-1 text-xs ${stat.warn ? "text-danger" : "text-text-muted"}`}>{stat.detail}</p>
          </Link>
        ))}
      </div>

      {/* Attendance: only shown once you've added subjects */}
      {subjects.length > 0 && (
        <section className="mb-4 rounded-card border border-border bg-surface p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-medium">
              Attendance{classesToday > 0 && <span className="font-normal text-text-muted"> · {classesToday} {classesToday === 1 ? "class" : "classes"} today</span>}
            </h2>
            <Link href="/attendance" className="text-xs text-accent">
              {classesToday > 0 ? "Mark today" : "Open"}
            </Link>
          </div>
          {attendanceWarnings.length === 0 ? (
            <p className="text-sm text-text-muted">Every subject is above its minimum. Keep it up.</p>
          ) : (
            <ul>
              {attendanceWarnings.map(({ subject, summary }) => (
                <li key={subject.id} className="border-b border-border last:border-b-0">
                  <Link href={`/subjects/${subject.id}`} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm hover:text-accent">
                    <span>
                      {subject.name}{" "}
                      <span className={summary.level === "low" ? "text-danger" : "text-warning"}>{formatPercent(summary.percent)}</span>
                    </span>
                    <span className="text-xs text-text-muted">{attendanceAdvice(summary)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Board items due within a week + what you're reading (only if there are any) */}
      {(dueSoon.length > 0 || currentReadings.length > 0) && (
        <section className="mb-4 rounded-card border border-border bg-surface p-4">
          <h2 className="mb-2 text-sm font-medium">Coming up</h2>
          <ul>
            {dueSoon.map((item) => (
              <li key={item.id} className="border-b border-border last:border-b-0">
                <Link href="/board" className="flex justify-between gap-3 py-2 text-sm hover:text-accent">
                  <span className="truncate">
                    {item.title} <span className="text-text-muted">· {field.trackerLabel}</span>
                  </span>
                  <span className={`shrink-0 text-xs ${item.dueDate !== null && item.dueDate < today ? "text-danger" : "text-text-muted"}`}>
                    {item.dueDate && formatDueLabel(item.dueDate, today)}
                  </span>
                </Link>
              </li>
            ))}
            {currentReadings.map((reading) => (
              <li key={reading.id} className="border-b border-border last:border-b-0">
                <Link href="/readings" className="flex justify-between gap-3 py-2 text-sm hover:text-accent">
                  <span className="truncate">{reading.title}</span>
                  <span className="shrink-0 text-xs text-text-muted">reading</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[3fr_2fr]">
        {/* Today's tasks, tickable right here */}
        <section className="rounded-card border border-border bg-surface p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-medium">Today&apos;s tasks</h2>
            <Link href="/tasks" className="text-xs text-accent">
              All tasks
            </Link>
          </div>
          {todaysTasks.length === 0 ? (
            <p className="py-3 text-sm text-text-muted">
              Nothing due today. <Link href="/tasks" className="text-accent">Plan something</Link>
            </p>
          ) : (
            <ul>
              {todaysTasks.slice(0, MAX_TASKS_SHOWN).map((task) => (
                <li key={task.id} className="flex items-center gap-3 border-b border-border py-2 text-sm last:border-b-0">
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={() => toggleTask(task)}
                    aria-label={`Mark "${task.title}" as done`}
                    className="h-4 w-4 accent-accent"
                  />
                  <span className="min-w-0 flex-1 truncate">{task.title}</span>
                  {task.dueDate && isOverdue(task, today) && (
                    <span className="shrink-0 text-xs text-danger">Overdue · {formatDueLabel(task.dueDate, today)}</span>
                  )}
                  {task.priority === "high" && (
                    <span className="shrink-0 rounded-control bg-danger-soft px-2 py-0.5 text-xs text-danger">High</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {todaysTasks.length > MAX_TASKS_SHOWN && (
            <p className="mt-2 text-xs text-text-muted">+{todaysTasks.length - MAX_TASKS_SHOWN} more on the Tasks page</p>
          )}
        </section>

        {/* Flashcards to review */}
        <section className="rounded-card border border-border bg-surface p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-sm font-medium">Review</h2>
            <Link href="/flashcards" className="text-xs text-accent">
              All decks
            </Link>
          </div>
          {decksWithDueCards.length === 0 ? (
            <p className="py-3 text-sm text-text-muted">
              {cards.length === 0 ? "No flashcards yet." : "No cards due. Nice work."}
            </p>
          ) : (
            <ul>
              {decksWithDueCards.map(({ deck, due }) => (
                <li key={deck.id} className="border-b border-border last:border-b-0">
                  <Link href={`/flashcards/${deck.id}`} className="flex justify-between py-2 text-sm hover:text-accent">
                    <span className="truncate">{deck.name}</span>
                    <span className="shrink-0 text-text-muted">{due} due</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* A tip from your field profile (src/config/fields.ts) */}
      <p className="mt-6 rounded-control border border-border px-4 py-3 text-sm text-text-muted">
        <span className="font-medium text-text">Tip for {field.label.toLowerCase()}:</span> {field.studyTip}
      </p>
    </>
  );
}
