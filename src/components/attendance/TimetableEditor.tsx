"use client";

import { useState } from "react";
import type { Subject } from "@/lib/subjects";
import { sortSubjects } from "@/lib/subjects";
import type { SlotType, TimetableSlot } from "@/lib/timetable";
import { DAY_NAMES, SLOT_TYPE_LABELS, createSlot, formatTime, slotsOnDay } from "@/lib/timetable";

type TimetableEditorProps = {
  subjects: Subject[];
  slots: TimetableSlot[];
  onAdd: (slot: TimetableSlot) => void;
  onDelete: (slotId: string) => void;
};

const fieldClasses =
  "rounded-control border border-border bg-surface px-2 py-1.5 text-sm outline-none focus:border-accent";

export default function TimetableEditor({ subjects, slots, onAdd, onDelete }: TimetableEditorProps) {
  const sorted = sortSubjects(subjects);
  const [day, setDay] = useState(0);
  const [subjectId, setSubjectId] = useState(sorted[0]?.id ?? "");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [type, setType] = useState<SlotType>("lecture");
  const [room, setRoom] = useState("");
  const [error, setError] = useState("");

  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? "Deleted subject";

  function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (subjectId === "") {
      setError("Add a subject first, on the Subjects page.");
      return;
    }
    if (end <= start) {
      setError("The class must end after it starts.");
      return;
    }
    onAdd(createSlot({ subjectId, day, start, end, type, room }));
    setError("");
  }

  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Day
          <select value={day} onChange={(e) => setDay(Number(e.target.value))} className={fieldClasses}>
            {DAY_NAMES.map((name, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Subject
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={fieldClasses}>
            {sorted.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Starts
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={fieldClasses} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Ends
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={fieldClasses} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Type
          <select value={type} onChange={(e) => setType(e.target.value as SlotType)} className={fieldClasses}>
            {(Object.keys(SLOT_TYPE_LABELS) as SlotType[]).map((t) => (
              <option key={t} value={t}>
                {SLOT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-text-muted">
          Room
          <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Optional" className={`${fieldClasses} w-24`} />
        </label>
        <button type="submit" className="rounded-control bg-accent px-4 py-1.5 text-sm font-medium text-on-accent hover:opacity-90">
          Add class
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DAY_NAMES.map((name, index) => {
          const daySlots = slotsOnDay(slots, index);
          if (daySlots.length === 0) return null;
          return (
            <div key={name}>
              <p className="mb-1 text-xs font-medium text-text-muted">{name}</p>
              <ul>
                {daySlots.map((slot) => (
                  <li key={slot.id} className="flex items-center justify-between gap-2 border-b border-border py-1.5 text-sm last:border-b-0">
                    <span className="min-w-0 truncate">
                      <span className="text-text-muted">{formatTime(slot.start)}</span> {subjectName(slot.subjectId)}
                      {slot.type !== "lecture" && <span className="text-xs text-text-muted"> · {SLOT_TYPE_LABELS[slot.type]}</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDelete(slot.id)}
                      aria-label={`Remove ${subjectName(slot.subjectId)} on ${name} at ${formatTime(slot.start)}`}
                      className="shrink-0 text-xs text-text-muted hover:text-danger"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      {slots.length === 0 && <p className="mt-3 text-sm text-text-muted">No classes yet. Add your weekly timetable once and marking attendance becomes one tap a day.</p>}
    </div>
  );
}
