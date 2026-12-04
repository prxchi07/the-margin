"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAttendanceRecords, useBoard, useCalendarSettings, useFocusSessions, usePractice, useProfile, useReadings, useSubjects, useTasks, useTimetable } from "@/hooks/useStudyData";
import { fieldWords } from "@/config/fieldSkins";
import FieldHero from "@/components/scene3d/FieldHero";
import FieldWidgets from "@/components/fields/FieldWidgets";
import { buildSceneData, sceneCaption } from "@/lib/sceneData";
import { celebrate } from "@/lib/celebrate";
import { useAttendanceActions } from "@/hooks/useAttendanceActions";
import { useNowMinutes } from "@/hooks/useNowMinutes";
import { classesToMark } from "@/lib/reminders";
import { buildPlan, planFor } from "@/lib/planner";
import { formatTime, slotRecordId } from "@/lib/timetable";
import type { AttendanceStatus } from "@/lib/attendance";
import { useFlashcards } from "@/hooks/useFlashcards";
import { usePet } from "@/hooks/usePet";
import { useToday } from "@/hooks/useToday";
import type { Task } from "@/lib/tasks";
import { completeTask, isOverdue, matchesFilter, sortTasks } from "@/lib/tasks";
import { formatMinutes } from "@/lib/timer";
import { isDue } from "@/lib/flashcards";
import { focusMinutesOn, focusStreak, formatLongDate } from "@/lib/stats";
import { formatDayCount, formatDueLabel } from "@/lib/dates";
import { attendanceAdvice, effectiveRule, formatPercent, summarize } from "@/lib/attendance";
import { slotsOnDate } from "@/lib/timetable";
import { boardDueSoon } from "@/lib/blocks";
import { looksFinished } from "@/lib/semesters";
import { issueNumber, leadStory } from "@/lib/frontPage";
import { firstName } from "@/lib/profile";
import { useLook } from "@/hooks/useLook";
import { BigFigure, Column, HandNote, Kicker, Stamp, StickyNote, tiltFor } from "@/components/ui/journal";

const MAX_TASKS_SHOWN = 6;
const MAX_STAMPS = 4;

/*
  The front page: your day laid out like a newspaper printed on notebook paper.
  It only READS the data the other pages write (plus ticking off tasks), so
  it's always in sync with them.
*/
export default function Dashboard() {
  const { tasks, loading: tasksLoading, saveTask } = useTasks();
  const { sessions, loading: sessionsLoading } = useFocusSessions();
  const { cards, reviewDays, loading: cardsLoading } = useFlashcards();
  const { logs: practiceLogs } = usePractice();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const { slots } = useTimetable();
  const { items: boardItems } = useBoard();
  const { readings } = useReadings();
  const { records } = useAttendanceRecords();
  const { markAttendance } = useAttendanceActions();
  const { calendar } = useCalendarSettings();
  const nowMinutes = useNowMinutes();
  const { profile } = useProfile();
  const { pet, loading: petLoading } = usePet();
  const { field, skin } = useLook();
  const today = useToday();

  if (today === null || tasksLoading || sessionsLoading || cardsLoading || subjectsLoading) {
    return <p className="font-hand text-2xl text-text-muted">Printing today&apos;s edition…</p>;
  }

  // ----- the numbers -----
  const todaysTasks = sortTasks(tasks.filter((task) => matchesFilter(task, "today", today)));
  const overdueCount = todaysTasks.filter((task) => isOverdue(task, today)).length;
  const minutesToday = focusMinutesOn(sessions, today);
  const streak = focusStreak(sessions, today);
  const cardsDue = cards.filter((card) => isDue(card, today)).length;
  const classesToday = slotsOnDate(slots, today).filter((slot) => subjects.some((s) => s.id === slot.subjectId)).length;
  const attendance = subjects
    .map((subject) => ({ subject, summary: summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule)) }))
    .filter(({ summary }) => summary.level !== "none")
    .sort((a, b) => (a.summary.percent ?? 0) - (b.summary.percent ?? 0)); // worst first
  const dueSoon = boardDueSoon(boardItems, today, 7).slice(0, 3);
  const currentReadings = readings.filter((reading) => reading.status === "reading").slice(0, 2);

  // Classes that have ended today but aren't marked yet (one tap each)
  const holidayDates = (calendar.holidays ?? []).map((holiday) => holiday.date);
  const toMark = nowMinutes === null ? [] : classesToMark(slots, records, subjects.map((s) => s.id), today, nowMinutes, holidayDates);
  const markClass = (slotId: string, subjectId: string, status: AttendanceStatus) =>
    markAttendance({ id: slotRecordId(today, slotId), subjectId, date: today, status, slotId }, null);
  // Today's share of the revision plan (see the Calendar page)
  const revision = planFor(buildPlan(subjects, today, calendar.planPerDay || 4), today);

  // First edition: a getting-started checklist until the basics are set up
  const setupSteps = [
    { label: "Add your subjects (or import a syllabus PDF)", done: subjects.length > 0, href: "/subjects" },
    { label: "Set up your timetable (or import a photo)", done: slots.length > 0, href: "/attendance" },
    { label: "Add an exam date", done: subjects.some((s) => s.examDates.length > 0), href: "/subjects" },
    { label: "Plan a task", done: tasks.length > 0, href: "/tasks" },
    { label: "Adopt a pet", done: pet.adopted || petLoading, href: "/pet" }, // counted as done while loading, so it doesn't flash
    { label: "Do one focus session", done: sessions.length > 0, href: "/focus" },
  ];
  const setupLeft = setupSteps.filter((step) => !step.done).length;
  const isFirstEdition = subjects.length === 0;

  // Your field's look: 3D scene, objects, widgets and words (see useLook)
  const sceneData = buildSceneData({ today, subjects, attendance, tasks, sessions, cardsDue });
  // Widgets that already show attendance replace the plain stamps
  const showStamps = !skin.widgets.some((w) => w === "vitals" || w === "ticker" || w === "elements");

  const story = leadStory({ today, subjects, attendance, overdueTasks: overdueCount, hasTasks: tasks.length > 0, cardsDue, focusStreak: streak });
  const storyColour = story.tone === "urgent" ? "text-danger" : story.tone === "warning" ? "text-warning" : "text-accent";
  const worst = attendance[0];

  // An arrow function created AFTER the null check: TypeScript knows "today" is a string here.
  const toggleTask = (task: Task) => {
    saveTask(completeTask(task, today));
    celebrate();
  };

  // The line under the masthead: counts that matter today
  const strap = [
    `No. ${issueNumber(today)}`,
    `${todaysTasks.length} ${todaysTasks.length === 1 ? "task" : "tasks"}`,
    classesToday > 0 ? `${classesToday} ${classesToday === 1 ? "class" : "classes"}` : "",
    `${cardsDue} ${cardsDue === 1 ? "card" : "cards"} due`,
  ].filter(Boolean);

  return (
    <article>
      {/* ---------- masthead ---------- */}
      <header className="mb-5">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b-[3px] border-double border-ink pb-2">
          <h1 className="font-display text-5xl leading-none sm:text-6xl">The Margin</h1>
          <p className="kicker pb-1 text-right">
            {formatLongDate(today)}
            {profile.course ? ` · ${profile.course}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-ink py-1">
          <p className="kicker">{strap.join(" · ")}</p>
          {/* Your field's objects, as a little row of icons in the masthead */}
          <span className="flex gap-2" style={{ color: "var(--field-1)" }} aria-hidden="true">
            {skin.motifs.map((Icon, i) => <Icon key={i} size={14} strokeWidth={1.75} />)}
          </span>
          {profile.name && <p className="kicker">Edition for {firstName(profile.name)}</p>}
        </div>
      </header>

      {/* ---------- hero band: the lead story next to your field's 3D scene ---------- */}
      <section className="reveal mb-8 grid grid-cols-1 items-center gap-2 border-b border-ink pb-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div>
            {isFirstEdition ? (
              <section>
                <Kicker className="text-accent">First edition</Kicker>
                <h2 className="mt-1 font-display text-4xl leading-[1.05] sm:text-[2.6rem]">
                  Welcome to The Margin, <em>your semester on one page</em>
                </h2>
                <p className="mt-2 text-sm text-text-muted">Every morning this page writes itself from your subjects, timetable and tasks. Six steps and it&apos;s yours.</p>
              </section>
            ) : (
            <section>
              <Kicker>
                <span style={{ color: "var(--field-ink-1)" }}>{skin.words.heroKicker}</span> · <span className={storyColour}>{story.kicker}</span>
              </Kicker>
              <Link href={story.href} className="group block">
                <h2 className="mt-1 font-display text-4xl leading-[1.05] group-hover:underline group-hover:decoration-1 sm:text-[2.6rem]">
                  {story.headline} {story.emphasis && <em>{story.emphasis}</em>}
                </h2>
              </Link>
              <p className="mt-2 text-sm text-text-muted">{story.summary}</p>
              <HandNote className="mt-1 -rotate-1" tone={story.tone === "urgent" ? "red" : "ink"}>
                {story.note}
              </HandNote>
            </section>
            )}
        </div>
        <figure>
          <FieldHero skin={skin} data={sceneData} />
          {/* What the 3D scene is drawing from your data */}
          <figcaption className="mt-1 text-center text-xs text-text-muted">{sceneCaption(skin.scene, sceneData).join(" · ")}</figcaption>
        </figure>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* ---------- left: lead story + today's list ---------- */}
        <div className="flex flex-col gap-8">

          {looksFinished(subjects, today) && (
            <Column kicker="Semester over?">
              <p className="text-sm">All your exams are behind you. <Link href="/semesters" className="text-accent underline">Start the next semester</Link>: this one is kept, with your SGPA added to your CGPA.</p>
            </Column>
          )}

          {setupLeft > 0 && (
            <Column kicker={`Getting started · ${setupSteps.length - setupLeft} of ${setupSteps.length}`}>
              <ul className="ruled">
                {setupSteps.map((step) => (
                  <li key={step.label} className="flex h-8 items-end gap-3 pb-1 text-sm">
                    <span aria-hidden="true" className={`font-hand text-xl leading-none ${step.done ? "text-success" : "text-text-muted"}`}>
                      {step.done ? "✓" : "○"}
                    </span>
                    {step.done ? (
                      <span className="text-text-muted line-through">{step.label}</span>
                    ) : (
                      <Link href={step.href} className="hover:text-accent hover:underline">
                        {step.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </Column>
          )}

          {toMark.length > 0 && (
            <Column kicker="Mark today's classes">
              <ul className="ruled">
                {toMark.map((slot) => {
                  const subject = subjects.find((s) => s.id === slot.subjectId);
                  return (
                    <li key={slot.id} className="flex h-8 items-end gap-2 pb-1 text-sm">
                      <span className="min-w-0 flex-1 truncate">
                        {subject?.name} <span className="text-xs text-text-muted">· {formatTime(slot.start)}</span>
                      </span>
                      <button type="button" onClick={() => markClass(slot.id, slot.subjectId, "present")} className="font-hand text-xl leading-none text-success hover:underline">
                        present
                      </button>
                      <button type="button" onClick={() => markClass(slot.id, slot.subjectId, "absent")} className="font-hand text-xl leading-none text-danger hover:underline">
                        absent
                      </button>
                      <button type="button" onClick={() => markClass(slot.id, slot.subjectId, "cancelled")} className="font-hand text-xl leading-none text-text-muted hover:underline">
                        cancelled
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Column>
          )}

          <Column kicker="Today's list">
            {todaysTasks.length === 0 ? (
              <div className="ruled py-1">
                <p className="flex h-8 items-end pb-1 text-sm text-text-muted">
                  Nothing due today.&nbsp;
                  <Link href="/tasks" className="text-accent underline-offset-2 hover:underline">
                    Plan something
                  </Link>
                </p>
              </div>
            ) : (
              <ul className="ruled">
                {todaysTasks.slice(0, MAX_TASKS_SHOWN).map((task) => {
                  const overdue = task.dueDate !== null && isOverdue(task, today);
                  return (
                    <li key={task.id} className="flex h-8 items-end gap-3 pb-1 text-sm">
                      <input
                        type="checkbox"
                        checked={false}
                        onChange={() => toggleTask(task)}
                        aria-label={`Mark "${task.title}" as done`}
                        className="mb-0.5 h-4 w-4 shrink-0 accent-accent"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {/* the highlighter goes on the words only, not the whole row */}
                        <span className={task.priority === "high" ? "highlight" : ""}>{task.title}</span>
                      </span>
                      {overdue && task.dueDate && <span className="shrink-0 font-hand text-lg leading-none text-danger">overdue · {formatDueLabel(task.dueDate, today)}</span>}
                      {!overdue && task.priority === "high" && <span className="shrink-0 font-hand text-lg leading-none text-danger">urgent!</span>}
                    </li>
                  );
                })}
              </ul>
            )}
            {todaysTasks.length > MAX_TASKS_SHOWN && (
              <Link href="/tasks" className="mt-2 inline-flex items-center gap-1 text-xs text-accent">
                {todaysTasks.length - MAX_TASKS_SHOWN} more on the task page <ArrowRight size={12} aria-hidden="true" />
              </Link>
            )}
          </Column>

          {(dueSoon.length > 0 || currentReadings.length > 0) && (
            <Column kicker="Coming up">
              <ul className="divide-y divide-border">
                {dueSoon.map((item) => (
                  <li key={item.id}>
                    <Link href="/board" className="flex items-baseline justify-between gap-3 py-2 text-sm hover:text-accent">
                      <span className="truncate">
                        <span className="font-display text-lg">{item.title}</span> <span className="text-xs text-text-muted">· {field.trackerLabel}</span>
                      </span>
                      <span className={`shrink-0 text-xs ${item.dueDate !== null && item.dueDate < today ? "text-danger" : "text-text-muted"}`}>
                        {item.dueDate && formatDueLabel(item.dueDate, today)}
                      </span>
                    </Link>
                  </li>
                ))}
                {currentReadings.map((reading) => (
                  <li key={reading.id}>
                    <Link href="/readings" className="flex items-baseline justify-between gap-3 py-2 text-sm hover:text-accent">
                      <span className="truncate font-display text-lg italic">{reading.title}</span>
                      <span className="shrink-0 text-xs text-text-muted">reading now</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Column>
          )}
        </div>

        {/* ---------- right: figures, stamps, sticky note ---------- */}
        <aside className="flex flex-col gap-7 lg:border-l lg:border-ink lg:pl-7">
          <Link href="/focus" className="tilt-card reveal block rounded-card p-3" style={{ "--i": 1 } as React.CSSProperties}>
            <BigFigure label="Focus today" value={formatMinutes(minutesToday)} />
            <HandNote tone={streak > 0 ? "green" : "ink"} className="mt-1">
              {minutesToday > 0 ? `${formatDayCount(streak)} in a row ✓` : streak > 0 ? `keep the ${formatDayCount(streak)} streak!` : "start one today →"}
            </HandNote>
          </Link>

          {showStamps && (
          <Column kicker="Attendance">
            {attendance.length === 0 ? (
              <p className="text-sm text-text-muted">
                No classes marked yet. <Link href="/attendance" className="text-accent">Open attendance</Link>
              </p>
            ) : (
              <>
                <Link href="/attendance" className="flex flex-wrap gap-3 py-1" aria-label="Open attendance">
                  {attendance.slice(0, MAX_STAMPS).map(({ subject, summary }) => (
                    <Stamp
                      key={subject.id}
                      value={formatPercent(summary.percent)}
                      label={subject.code || subject.name}
                      tone={summary.level === "low" ? "bad" : summary.level === "edge" ? "edge" : "good"}
                      tilt={tiltFor(subject.id) * 3}
                    />
                  ))}
                </Link>
                {worst && worst.summary.level !== "safe" && (
                  <HandNote tone="red" className="mt-1">
                    {worst.subject.name}: {attendanceAdvice(worst.summary).toLowerCase()}
                  </HandNote>
                )}
              </>
            )}
          </Column>
          )}

          {/* Your field's signature widgets (chosen by its skin) */}
          <FieldWidgets
            skin={skin}
            data={{ today, subjects, attendance, tasks, sessions, practice: practiceLogs, reviewDays, board: boardItems, readings }}
          />

          <Link href="/flashcards" className="tilt-card block self-start">
            <StickyNote tilt={2} className="w-48">
              <p className="font-hand text-2xl leading-none">{cardsDue === 0 ? "no cards due" : fieldWords(skin.words.cardsDue, cardsDue)}</p>
              <p className="mt-1 text-xs">{cardsDue === 0 ? "all caught up" : "review now →"}</p>
            </StickyNote>
          </Link>

          {revision && (revision.topics.length > 0 || revision.revise.length > 0) && (
            <Column kicker="Revise today">
              {revision.revise.map((item) => (
                <HandNote key={item.subjectId} tone="red" className="text-lg">
                  {item.subjectName}: {item.examLabel.toLowerCase()} tomorrow — revise it all
                </HandNote>
              ))}
              <ul className="text-sm">
                {revision.topics.map((topic) => (
                  <li key={topic.topicId} className="border-b border-rule py-1">
                    {topic.title} <span className="kicker">· {topic.subjectName.split(" ").map((word) => word[0]).join("")}</span>
                  </li>
                ))}
              </ul>
              <Link href="/calendar" className="mt-1 inline-flex items-center gap-1 text-xs text-accent">
                Full plan <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </Column>
          )}

          <Column kicker="Editor's note">
            <p className="font-display text-xl italic leading-snug">&ldquo;{field.studyTip}&rdquo;</p>
            <p className="mt-1 text-xs text-text-muted">— tip for {field.label.toLowerCase()}</p>
          </Column>
        </aside>
      </div>
    </article>
  );
}
