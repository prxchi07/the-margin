"use client";

import { useState } from "react";
import type { NewTaskInput, Priority, Repeat } from "@/lib/tasks";
import { parseQuickAdd } from "@/lib/quickAdd";
import { formatDueLabel } from "@/lib/dates";

type AddTaskFormProps = {
  onAdd: (input: NewTaskInput) => void; // the parent decides what "adding" means
  today: string; // used as the default due date
  subjectNames: string[]; // your subjects, suggested while typing
};

const inputClasses =
  "rounded-control border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent";

export default function AddTaskForm({ onAdd, today, subjectNames }: AddTaskFormProps) {
  // Each form field is "controlled": React state holds its value.
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(today);
  const [priority, setPriority] = useState<Priority>("medium");
  const [subject, setSubject] = useState("");
  const [repeat, setRepeat] = useState<Repeat>("none");
  const [showMore, setShowMore] = useState(false);
  const [error, setError] = useState("");

  // What quick add understood so far, shown under the box
  const understood = title.trim() === "" ? null : parseQuickAdd(title, today);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser from reloading the page (default form behaviour)

    if (title.trim() === "") {
      setError("Enter a task name first.");
      return;
    }

    // Quick add: a date or priority typed at the end of the name wins over the boxes
    const parsed = parseQuickAdd(title, today);
    onAdd({
      title: parsed.title,
      dueDate: parsed.dueDate ?? (dueDate === "" ? null : dueDate),
      priority: parsed.priority ?? priority,
      subject,
      repeat,
    });

    // Clear the name for the next task, but keep date/priority/subject:
    // people often add several similar tasks in a row.
    setTitle("");
    setError("");
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 rounded-card border border-border bg-surface p-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setError("");
          }}
          placeholder="Add a task, e.g. DBMS quiz friday high"
          aria-label="Task name"
          className={`${inputClasses} flex-1`}
        />
        <input
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          aria-label="Due date"
          className={inputClasses}
        />
        <select
          value={priority}
          onChange={(event) => setPriority(event.target.value as Priority)}
          aria-label="Priority"
          className={inputClasses}
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90"
        >
          Add
        </button>
      </div>

      {understood && (understood.dueDate || understood.priority) && (
        <p className="mt-2 text-xs text-text-muted">
          Understood: &quot;{understood.title}&quot;
          {understood.dueDate && ` · due ${formatDueLabel(understood.dueDate, today)} (${understood.dueDate})`}
          {understood.priority && ` · ${understood.priority} priority`}
        </p>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {showMore && (
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Subject, e.g. DBMS"
            aria-label="Subject"
            list="task-subject-options" // links to the <datalist> below: the browser suggests these as you type
            className={`${inputClasses} flex-1`}
          />
          <datalist id="task-subject-options">
            {subjectNames.map((subjectName) => (
              <option key={subjectName} value={subjectName} />
            ))}
          </datalist>
          <select
            value={repeat}
            onChange={(event) => setRepeat(event.target.value as Repeat)}
            aria-label="Repeat"
            className={inputClasses}
          >
            <option value="none">Doesn&apos;t repeat</option>
            <option value="daily">Every day</option>
            <option value="weekly">Every week</option>
          </select>
        </div>
      )}

      <button
        type="button" // type="button" so clicking it doesn't submit the form
        onClick={() => setShowMore(!showMore)}
        className="mt-2 text-xs text-text-muted hover:text-text"
      >
        {showMore ? "Fewer options" : "More options (subject, repeat)"}
      </button>
    </form>
  );
}
