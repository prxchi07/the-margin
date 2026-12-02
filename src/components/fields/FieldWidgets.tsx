"use client";

import Link from "next/link";
import type { FieldSkin, WidgetId } from "@/config/fieldSkins";
import type { Subject } from "@/lib/subjects";
import { nextExam } from "@/lib/subjects";
import type { Task } from "@/lib/tasks";
import type { FocusSession } from "@/lib/timer";
import type { BoardItem, PracticeLog, Reading } from "@/lib/blocks";
import type { AttendanceSummary } from "@/lib/attendance";
import { formatPercent } from "@/lib/attendance";
import { allTopics, progress } from "@/lib/syllabus";
import { addDays, formatDueLabel } from "@/lib/dates";
import { Column } from "@/components/ui/journal";

/*
  Signature widgets for the front page. Each is a small, reusable component
  fed with real data; the field skin (src/config/fieldSkins.ts) only chooses
  WHICH ones to show and what to call them. Any field can use any widget.
*/

export type WidgetData = {
  today: string;
  subjects: Subject[];
  attendance: { subject: Subject; summary: AttendanceSummary }[];
  tasks: Task[];
  sessions: FocusSession[];
  practice: PracticeLog[];
  reviewDays: { id: string; reviews: number }[];
  board: BoardItem[];
  readings: Reading[];
};

export default function FieldWidgets({ skin, data }: { skin: FieldSkin; data: WidgetData }) {
  return (
    <>
      {skin.widgets.map((id) => (
        <Widget key={id} id={id} skin={skin} data={data} />
      ))}
    </>
  );
}

function Widget({ id, skin, data }: { id: WidgetId; skin: FieldSkin; data: WidgetData }) {
  switch (id) {
    case "heatmap": return <Heatmap label={skin.words.heatmap} data={data} />;
    case "vitals": return <Vitals data={data} />;
    case "docket": return <Docket data={data} />;
    case "ticker": return <Ticker data={data} />;
    case "kpis": return <Kpis data={data} />;
    case "elements": return <Elements data={data} />;
    case "bookshelf": return <Bookshelf data={data} />;
    case "doneLog": return <DoneLog label={skin.words.doneLog} style={skin.words.doneStyle} data={data} />;
  }
}

// ---------------------------------------------------------------- heatmap
/** A GitHub-style grid: 15 weeks × 7 days, darker = more study that day. */
function Heatmap({ label, data }: { label: string; data: WidgetData }) {
  const weeks = 15;
  // Score per day: focus minutes + 5 per practice question + 1 per card reviewed
  const score = new Map<string, number>();
  const add = (day: string, value: number) => score.set(day, (score.get(day) ?? 0) + value);
  data.sessions.forEach((s) => add(s.dateKey, s.minutes));
  data.practice.forEach((p) => add(p.date, p.count * 5));
  data.reviewDays.forEach((r) => add(r.id, r.reviews));
  // Start on the Monday 14 weeks before this week's Monday
  const todayIndex = (new Date(`${data.today}T00:00:00`).getDay() + 6) % 7;
  const start = addDays(data.today, -todayIndex - (weeks - 1) * 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  const level = (value: number) => (value === 0 ? 0 : value < 25 ? 1 : value < 60 ? 2 : value < 120 ? 3 : 4);
  const active = days.filter((d) => d <= data.today && (score.get(d) ?? 0) > 0).length;
  return (
    <Column kicker={`${label} · ${active} days`}>
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`${active} active days in the last ${weeks} weeks`}>
        {days.map((day) => {
          const l = day > data.today ? -1 : level(score.get(day) ?? 0);
          return (
            <div
              key={day}
              title={day <= data.today ? `${formatDueLabel(day, data.today)}: ${Math.round(score.get(day) ?? 0)} points` : undefined}
              className="aspect-square rounded-[2px]"
              style={{ background: l < 0 ? "transparent" : l === 0 ? "var(--surface-muted)" : `color-mix(in oklab, var(--field-1) ${l * 25}%, var(--surface-muted))` }}
            />
          );
        })}
      </div>
      <p className="mt-1 text-right text-[10px] text-text-muted">less ▢▣■ more</p>
    </Column>
  );
}

// ---------------------------------------------------------------- vitals
/** Attendance per subject as a heart-monitor line: steady when safe, erratic when low. */
function Vitals({ data }: { data: WidgetData }) {
  if (data.attendance.length === 0) return null;
  return (
    <Column kicker="Vitals · attendance">
      <ul className="flex flex-col gap-1.5">
        {data.attendance.slice(0, 5).map(({ subject, summary }) => {
          const colour = summary.level === "low" ? "var(--danger)" : summary.level === "edge" ? "var(--warning)" : "var(--field-ink-1)";
          const spike = summary.level === "low" ? 4 : summary.level === "edge" ? 7 : 10;
          const points = `0,12 30,12 34,${12 - spike} 38,${12 + spike} 42,12 70,12 74,${12 - spike} 78,${12 + spike} 82,12 120,12`;
          return (
            <li key={subject.id}>
              <Link href={`/subjects/${subject.id}`} className="flex items-center gap-2 text-sm hover:text-accent">
                <span className="w-24 truncate">{subject.code || subject.name}</span>
                <svg width="120" height="24" viewBox="0 0 120 24" aria-hidden="true" className="shrink-0">
                  <polyline points={points} fill="none" stroke={colour} strokeWidth="1.2" opacity="0.3" />
                  <polyline className="ecg-line" points={points} fill="none" stroke={colour} strokeWidth="2" style={{ animationDuration: summary.level === "low" ? "1.3s" : "2.4s" }} />
                </svg>
                <span className="ml-auto font-display text-lg" style={{ color: colour }}>{formatPercent(summary.percent)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Column>
  );
}

// ---------------------------------------------------------------- docket
/** Upcoming deadlines (exams, tasks, board items) as a numbered court docket. */
function Docket({ data }: { data: WidgetData }) {
  const year = data.today.slice(0, 4);
  const entries = [
    ...data.subjects.flatMap((s) => {
      const exam = nextExam(s, data.today);
      return exam ? [{ date: exam.date, title: `${s.name} — ${exam.label}`, href: `/subjects/${s.id}`, kind: "Exam" }] : [];
    }),
    ...data.tasks.filter((t) => !t.done && t.dueDate && t.dueDate >= data.today).map((t) => ({ date: t.dueDate as string, title: t.title, href: "/tasks", kind: "Task" })),
    ...data.board.filter((b) => b.status !== "done" && b.dueDate && b.dueDate >= data.today).map((b) => ({ date: b.dueDate as string, title: b.title, href: "/board", kind: "Matter" })),
  ]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .slice(0, 5);
  if (entries.length === 0) return null;
  return (
    <Column kicker="The docket">
      <ol>
        {entries.map((entry, i) => (
          <li key={i} className="border-b border-rule py-1.5 text-sm last:border-b-0">
            <Link href={entry.href} className="flex items-baseline gap-2 hover:text-accent">
              <span className="font-mono text-[11px] text-text-muted">{year}/{String(i + 1).padStart(3, "0")}</span>
              <span className="min-w-0 flex-1 truncate">{entry.title}</span>
              <span className="shrink-0 text-xs text-text-muted">{formatDueLabel(entry.date, data.today)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Column>
  );
}

// ---------------------------------------------------------------- ticker
/** Subjects scrolling past like share prices: attendance %, ▲ above the minimum, ▼ below. */
function Ticker({ data }: { data: WidgetData }) {
  if (data.attendance.length === 0) return null;
  const items = data.attendance.map(({ subject, summary }) => {
    const gap = (summary.percent ?? 0) - summary.rule;
    return { id: subject.id, code: subject.code || subject.name.split(" ").map((w) => w[0]).join(""), percent: formatPercent(summary.percent), gap };
  });
  const row = (copy: number) =>
    items.map((item) => (
      <span key={`${copy}-${item.id}`} className="mx-4 inline-flex items-baseline gap-1.5 font-mono text-sm">
        <span className="font-semibold">{item.code}</span>
        <span>{item.percent}</span>
        <span style={{ color: item.gap >= 0 ? "var(--monitor-line)" : "var(--screen-bad)" }}>
          {item.gap >= 0 ? "▲" : "▼"} {Math.abs(Math.round(item.gap))}
        </span>
      </span>
    ));
  return (
    <Column kicker="Attendance ticker">
      {/* The row is written twice so the scrolling loop never shows a gap */}
      <div className="overflow-hidden whitespace-nowrap rounded-control bg-screen py-1.5 text-screen-ink">
        <div className="ticker-track inline-block">{row(0)}{row(1)}</div>
      </div>
    </Column>
  );
}

// ---------------------------------------------------------------- KPIs
/** Key numbers against targets, as progress bars. */
function Kpis({ data }: { data: WidgetData }) {
  const weekStart = addDays(data.today, -6);
  const focusHours = data.sessions.filter((s) => s.dateKey >= weekStart).reduce((sum, s) => sum + s.minutes, 0) / 60;
  const topics = data.subjects.flatMap((s) => allTopics(s.syllabus));
  const safe = data.attendance.filter((a) => a.summary.level === "safe").length;
  const kpis = [
    { label: "Focus this week", value: `${focusHours.toFixed(1)} h`, ratio: focusHours / 10, target: "target 10 h" },
    { label: "Syllabus covered", value: `${Math.round(progress(topics) * 100)}%`, ratio: progress(topics), target: `${topics.length} topics` },
    { label: "Subjects safe", value: `${safe}/${data.attendance.length || 0}`, ratio: data.attendance.length ? safe / data.attendance.length : 0, target: "attendance" },
  ];
  return (
    <Column kicker="Key results">
      <ul className="flex flex-col gap-2.5">
        {kpis.map((kpi) => (
          <li key={kpi.label}>
            <div className="flex items-baseline justify-between text-sm">
              <span>{kpi.label}</span>
              <span className="font-display text-xl">{kpi.value}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-surface-muted">
              <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, kpi.ratio * 100)}%`, background: "var(--field-1)" }} />
            </div>
            <p className="mt-0.5 text-right text-[10px] text-text-muted">{kpi.target}</p>
          </li>
        ))}
      </ul>
    </Column>
  );
}

// ---------------------------------------------------------------- elements
/** Subjects as periodic-table tiles: symbol from the name, number = order, mass = credits. */
function Elements({ data }: { data: WidgetData }) {
  if (data.subjects.length === 0) return null;
  // A two-letter symbol per subject, like an element: first letter + a later letter,
  // trying letters in order until the symbol is unique ("Database Management" → Dm, "Discrete Maths" → Di)
  const used = new Set<string>();
  const symbols = new Map<string, string>();
  for (const subject of data.subjects) {
    const words = subject.name.split(/\s+/).filter(Boolean);
    const first = (words[0]?.[0] ?? "?").toUpperCase();
    const candidates = [words[1]?.[0], ...subject.name.slice(1).replace(/[^a-z]/gi, "")].filter(Boolean) as string[];
    const symbol = candidates.map((letter) => first + letter.toLowerCase()).find((option) => !used.has(option)) ?? first;
    used.add(symbol);
    symbols.set(subject.id, symbol);
  }
  return (
    <Column kicker="Your elements">
      <div className="grid grid-cols-4 gap-1.5">
        {data.subjects.slice(0, 8).map((subject, i) => {
          const level = data.attendance.find((a) => a.subject.id === subject.id)?.summary.level ?? "none";
          const colour = level === "low" ? "var(--danger)" : level === "edge" ? "var(--warning)" : "var(--field-ink-1)";
          return (
            <Link key={subject.id} href={`/subjects/${subject.id}`} className="tilt-card aspect-square rounded-sm border-2 p-1 leading-none" style={{ borderColor: colour }}>
              <span className="block text-[9px] text-text-muted">{i + 1}</span>
              <span className="block text-center font-display text-2xl" style={{ color: colour }}>{symbols.get(subject.id)}</span>
              <span className="block truncate text-center text-[8px] text-text-muted">{subject.credits ?? "–"}</span>
            </Link>
          );
        })}
      </div>
    </Column>
  );
}

// ---------------------------------------------------------------- bookshelf
/** Your reading list as book spines standing on a shelf (with a 3D lean on hover). */
function Bookshelf({ data }: { data: WidgetData }) {
  // Your readings first, then your subjects as "textbooks", so the shelf never looks empty
  const books = [
    ...data.readings.map((r) => ({ id: r.id, title: r.title, reading: r.status === "reading" })),
    ...data.subjects.map((s) => ({ id: s.id, title: s.name, reading: false })),
  ];
  if (books.length === 0) return null;
  const colours = ["var(--field-1)", "var(--field-2)", "var(--field-3)", "var(--accent)"];
  return (
    <Column kicker="On the shelf">
      <div className="flex h-36 items-end gap-1 border-b-4 border-ink px-1 [perspective:600px]">
        {books.slice(0, 9).map((book, i) => (
          <Link
            key={book.id}
            href="/readings"
            title={book.title}
            className="book-spine flex w-7 items-center justify-center rounded-t-sm"
            style={{ height: `${70 + ((i * 37) % 30)}%`, background: colours[i % colours.length] }}
          >
            <span className="max-h-full truncate text-[10px] font-medium text-on-accent [writing-mode:vertical-rl]">{book.title}</span>
          </Link>
        ))}
      </div>
      {books.some((b) => b.reading) && <p className="mt-1 text-xs text-text-muted">Reading now: {books.find((b) => b.reading)?.title}</p>}
    </Column>
  );
}

// ---------------------------------------------------------------- done log
/** Recently finished tasks, written in the field's style (a git log, a ledger…). */
function DoneLog({ label, style, data }: { label: string; style: FieldSkin["words"]["doneStyle"]; data: WidgetData }) {
  const done = data.tasks
    .filter((t) => t.done && t.completedAt)
    .sort((a, b) => ((a.completedAt ?? "") < (b.completedAt ?? "") ? 1 : -1))
    .slice(0, 4);
  if (done.length === 0) return null;
  // A short stable "hash" from the task id, like a git commit id
  const hash = (id: string) => id.replace(/[^a-f0-9]/gi, "").slice(0, 7).toLowerCase().padEnd(7, "0");
  return (
    <Column kicker={label}>
      <ul className={style === "git" ? "font-mono text-xs" : "text-sm"}>
        {done.map((task) => (
          <li key={task.id} className="flex items-baseline gap-2 border-b border-rule py-1 last:border-b-0">
            {style === "git" && <span style={{ color: "var(--field-ink-2)" }}>{hash(task.id)}</span>}
            {style === "ledger" && <span className="text-success">✓ Cr</span>}
            {style === "chart" && <span style={{ color: "var(--field-1)" }}>▲</span>}
            {style === "plain" && <span className="text-success">✓</span>}
            <span className="min-w-0 flex-1 truncate">{task.title}</span>
            <span className="shrink-0 text-[10px] text-text-muted">{formatDueLabel((task.completedAt ?? "").slice(0, 10), data.today)}</span>
          </li>
        ))}
      </ul>
    </Column>
  );
}
