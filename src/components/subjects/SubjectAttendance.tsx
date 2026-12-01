"use client";

import { useState } from "react";
import type { AttendanceRecord, AttendanceStatus, AttendanceSummary } from "@/lib/attendance";
import { statusLabels } from "@/lib/attendance";
import { formatDueLabel } from "@/lib/dates";
import AttendanceMeter from "@/components/attendance/AttendanceMeter";

type SubjectAttendanceProps = {
  subjectId: string;
  summary: AttendanceSummary;
  records: AttendanceRecord[]; // this subject's records
  today: string;
  onMark: (record: Omit<AttendanceRecord, "createdAt">) => void;
  onDelete: (record: AttendanceRecord) => void;
};

const statusStyles: Record<AttendanceStatus, string> = {
  present: "text-success",
  absent: "text-danger",
  cancelled: "text-text-muted",
};

export default function SubjectAttendance({ subjectId, summary, records, today, onMark, onDelete }: SubjectAttendanceProps) {
  const [date, setDate] = useState(today);

  // Newest first: by date, then by when it was marked
  const history = [...records].sort((a, b) =>
    a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1,
  );

  function mark(status: AttendanceStatus) {
    // A class marked here isn't tied to a timetable slot, so it gets its own random id
    onMark({ id: crypto.randomUUID(), subjectId, date, status, slotId: null });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-card border border-border bg-surface p-4">
        <AttendanceMeter summary={summary} />
      </div>

      <div className="rounded-card border border-border bg-surface p-4">
        <p className="kicker mb-3 border-b border-ink pb-1">Mark a class</p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Class date"
            className="rounded-control border border-border bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
          {(Object.keys(statusLabels) as AttendanceStatus[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => mark(status)}
              className="rounded-control border border-border px-3 py-1.5 text-sm hover:bg-surface-muted"
            >
              {statusLabels[status]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-text-muted">
          For classes in your weekly timetable, marking from the Attendance page is quicker.
        </p>
      </div>

      <div className="rounded-card border border-border bg-surface px-4">
        {history.length === 0 ? (
          <p className="py-4 text-center text-sm text-text-muted">No classes marked yet.</p>
        ) : (
          <ul>
            {history.map((record) => (
              <li key={record.id} className="flex items-center justify-between border-b border-border py-2 text-sm last:border-b-0">
                <span>{formatDueLabel(record.date, today)}</span>
                <span className="flex items-center gap-3">
                  <span className={statusStyles[record.status]}>{statusLabels[record.status]}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Remove this class from your attendance?")) onDelete(record);
                    }}
                    className="text-xs text-text-muted hover:text-danger"
                  >
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
