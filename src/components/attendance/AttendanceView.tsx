"use client";

import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import Link from "next/link";
import { useAttendanceRecords, useProfile, useSubjects, useTimetable } from "@/hooks/useStudyData";
import { useAttendanceActions } from "@/hooks/useAttendanceActions";
import { useToday } from "@/hooks/useToday";
import type { AttendanceLevel, AttendanceStatus } from "@/lib/attendance";
import { effectiveRule, statusLabels, summarize } from "@/lib/attendance";
import { formatLongDate } from "@/lib/stats";
import { SLOT_TYPE_LABELS, formatTime, slotRecordId, slotsOnDate } from "@/lib/timetable";
import { Stamp, tiltFor, SubjectDot } from "@/components/ui/journal";
import { formatPercent } from "@/lib/attendance";
import AttendanceMeter from "./AttendanceMeter";
import TimetableEditor from "./TimetableEditor";
import TimetableImport from "./TimetableImport";
import ShareButton from "@/components/share/ShareButton";
import { timetablePayload } from "@/lib/share";

// Worst first, so subjects that need attention are at the top
const levelOrder: Record<AttendanceLevel, number> = { low: 0, edge: 1, safe: 2, none: 3 };

const markButtonStyles: Record<AttendanceStatus, string> = {
  present: "border-success bg-success-soft text-success",
  absent: "border-danger bg-danger-soft text-danger",
  cancelled: "border-border bg-surface-muted text-text",
};

export default function AttendanceView() {
  const { subjects, loading: subjectsLoading, addSubject } = useSubjects();
  const { slots, loading: slotsLoading, addSlot, deleteSlot } = useTimetable();
  const { records, loading: recordsLoading } = useAttendanceRecords();
  const { profile, loading: profileLoading } = useProfile();
  const { markAttendance } = useAttendanceActions();
  const today = useToday();
  // Which day you're marking; defaults to today but you can catch up on past days
  const [chosenDate, setChosenDate] = useState<string | null>(null);

  if (today === null || subjectsLoading || slotsLoading || recordsLoading || profileLoading) {
    return <p className="text-sm text-text-muted">Loading attendance…</p>;
  }

  const date = chosenDate ?? today;
  const profileCourseTitle = profile.course || "Class";
  const daySlots = slotsOnDate(slots, date).filter((slot) => subjects.some((s) => s.id === slot.subjectId));
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";

  function mark(slotId: string, subjectId: string, status: AttendanceStatus) {
    const id = slotRecordId(date, slotId);
    const previous = records.find((r) => r.id === id) ?? null;
    if (previous?.status === status) return; // already marked this way
    markAttendance({ id, subjectId, date, status, slotId }, previous);
  }

  const overview = subjects
    .map((subject) => ({
      subject,
      summary: summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule)),
    }))
    .sort((a, b) => levelOrder[a.summary.level] - levelOrder[b.summary.level]);

  if (subjects.length === 0) {
    return (
      <>
        {/* A timetable photo can create the subjects too */}
        <TimetableImport subjects={subjects} addSubject={addSubject} addSlot={addSlot} />
        <div className="rounded-card border border-border bg-surface">
          <EmptyState>
            <Link href="/subjects" className="text-accent">
              Add your subjects
            </Link>{" "}
            first, or import your timetable above, then mark classes here.
          </EmptyState>
        </div>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-card border border-border bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="kicker">{date === today ? "Today's classes" : "Classes on"} · {formatLongDate(date)}</h2>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setChosenDate(e.target.value || null)}
            aria-label="Day to mark"
            className="rounded-control border border-border bg-surface px-2 py-1 text-sm outline-none focus:border-accent"
          />
        </div>
        {daySlots.length === 0 ? (
          <p className="text-sm text-text-muted">No classes in your timetable on this day.</p>
        ) : (
          <ul>
            {daySlots.map((slot) => {
              const record = records.find((r) => r.id === slotRecordId(date, slot.id));
              return (
                <li key={slot.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-b-0">
                  <span className="text-sm">
                    <span className="text-text-muted">{formatTime(slot.start)}</span> {subjectName(slot.subjectId)}
                    {slot.type !== "lecture" && <span className="text-xs text-text-muted"> · {SLOT_TYPE_LABELS[slot.type]}</span>}
                  </span>
                  <span className="flex gap-1.5">
                    {(Object.keys(statusLabels) as AttendanceStatus[]).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => mark(slot.id, slot.subjectId, status)}
                        aria-pressed={record?.status === status}
                        className={`rounded-control border px-2.5 py-1 text-xs ${
                          record?.status === status ? markButtonStyles[status] : "border-border text-text-muted hover:text-text"
                        }`}
                      >
                        {statusLabels[status]}
                      </button>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="kicker mb-3 border-b border-ink pb-1">All subjects</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {overview.map(({ subject, summary }) => (
            <li key={subject.id}>
              <Link href={`/subjects/${subject.id}`} className="tilt-card block rounded-card border border-border bg-surface p-4 hover:border-accent">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <p className="font-display text-2xl leading-tight"><SubjectDot subjectId={subject.id} />{subject.name}</p>
                  <Stamp
                    value={formatPercent(summary.percent)}
                    label={subject.code || "attendance"}
                    tone={summary.level === "low" ? "bad" : summary.level === "edge" ? "edge" : summary.level === "none" ? "none" : "good"}
                    tilt={tiltFor(subject.id) * 3}
                    size={58}
                  />
                </div>
                <AttendanceMeter summary={summary} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="kicker mb-3 border-b border-ink pb-1">Weekly timetable</h2>
        <TimetableImport subjects={subjects} addSubject={addSubject} addSlot={addSlot} />
        <TimetableEditor subjects={subjects} slots={slots} onAdd={addSlot} onDelete={deleteSlot} />
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {slots.length > 0 && <ShareButton type="timetable" title={`${profileCourseTitle} timetable`} makePayload={() => timetablePayload(subjects, slots)} />}
          <Link href="/share" className="text-accent">
            Have a classmate&apos;s code? Import it
          </Link>
        </div>
      </section>
    </div>
  );
}
