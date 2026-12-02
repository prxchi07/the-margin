"use client";

import { celebrate } from "@/lib/celebrate";
import { useState } from "react";
import type { Priority, Task } from "@/lib/tasks";
import { completeTask, createSubtask, isOverdue, reopenTask } from "@/lib/tasks";
import { formatDueLabel } from "@/lib/dates";
import { useChainedEdits } from "@/hooks/useChainedEdits";

type TaskItemProps = {
  task: Task;
  today: string;
  onChange: (updated: Task) => void;
  onDelete: (id: string) => void;
};

// Colour of the priority pill, using design tokens only
// Priority is written in the margin by hand: red and loud for high, quiet for low
const priorityNotes: Record<Priority, { text: string; style: string }> = {
  high: { text: "urgent!", style: "text-danger" },
  medium: { text: "", style: "" },
  low: { text: "whenever", style: "text-text-muted" },
};

export default function TaskItem({ task, today, onChange, onDelete }: TaskItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");

  const overdue = isOverdue(task, today);
  const doneSubtasks = task.subtasks.filter((subtask) => subtask.done).length;

  // Quick clicks (e.g. ticking two subtasks) build on each other instead of
  // on a task value that hasn't come back from the database yet
  const chain = useChainedEdits(task);
  function apply(change: (current: Task) => Task) {
    onChange(chain(change));
  }

  function toggleDone() {
    if (!task.done) celebrate();
    apply((current) => (current.done ? reopenTask(current) : completeTask(current, today)));
  }

  function toggleSubtask(subtaskId: string) {
    apply((current) => ({
      ...current,
      subtasks: current.subtasks.map((subtask) =>
        subtask.id === subtaskId ? { ...subtask, done: !subtask.done } : subtask,
      ),
    }));
  }

  function addSubtask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newSubtask.trim() === "") return;
    const subtask = createSubtask(newSubtask);
    apply((current) => ({ ...current, subtasks: [...current.subtasks, subtask] }));
    setNewSubtask("");
  }

  function deleteSubtask(subtaskId: string) {
    apply((current) => ({ ...current, subtasks: current.subtasks.filter((subtask) => subtask.id !== subtaskId) }));
  }

  function handleDelete() {
    // A simple browser confirm box, so one mis-click can't delete a task
    if (window.confirm(`Delete "${task.title}"?`)) onDelete(task.id);
  }

  return (
    <li className="border-b border-rule py-3 last:border-b-0">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={task.done}
          onChange={toggleDone}
          aria-label={`Mark "${task.title}" as ${task.done ? "not done" : "done"}`}
          className="mt-1 h-4 w-4 accent-accent"
        />

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className={`text-left text-[15px] ${task.done ? "text-text-muted line-through" : ""}`}
          >
            {/* High-priority tasks get the highlighter */}
            <span className={task.priority === "high" && !task.done ? "highlight" : ""}>{task.title}</span>
          </button>

          {/* Small details line under the title */}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
            {task.dueDate && (
              <span className={overdue ? "font-medium text-danger" : ""}>
                {overdue ? "Overdue · " : ""}
                {formatDueLabel(task.dueDate, today)}
              </span>
            )}
            {task.subject && (
              <span className="kicker">{task.subject}</span>
            )}
            {task.repeat !== "none" && <span>Repeats {task.repeat}</span>}
            {task.subtasks.length > 0 && (
              <span>
                {doneSubtasks}/{task.subtasks.length} subtasks
              </span>
            )}
          </div>
        </div>

        {priorityNotes[task.priority].text && !task.done && (
          <span className={`font-hand text-xl leading-none ${priorityNotes[task.priority].style}`}>{priorityNotes[task.priority].text}</span>
        )}
        <button
          type="button"
          onClick={handleDelete}
          aria-label={`Delete "${task.title}"`}
          className="text-xs text-text-muted hover:text-danger"
        >
          Delete
        </button>
      </div>

      {/* Subtasks: shown when the task title is clicked */}
      {expanded && (
        <div className="ml-7 mt-2">
          <ul>
            {task.subtasks.map((subtask) => (
              <li key={subtask.id} className="flex items-center gap-2 py-1 text-sm">
                <input
                  type="checkbox"
                  checked={subtask.done}
                  onChange={() => toggleSubtask(subtask.id)}
                  aria-label={`Mark subtask "${subtask.title}" as done`}
                  className="h-3.5 w-3.5 accent-accent"
                />
                <span className={`flex-1 ${subtask.done ? "text-text-muted line-through" : ""}`}>
                  {subtask.title}
                </span>
                <button
                  type="button"
                  onClick={() => deleteSubtask(subtask.id)}
                  aria-label={`Delete subtask "${subtask.title}"`}
                  className="text-xs text-text-muted hover:text-danger"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={addSubtask} className="mt-1 flex gap-2">
            <input
              value={newSubtask}
              onChange={(event) => setNewSubtask(event.target.value)}
              placeholder="Add a subtask"
              aria-label="New subtask"
              className="flex-1 rounded-control border border-border bg-surface px-2 py-1 text-sm outline-none focus:border-accent"
            />
            <button type="submit" className="text-sm text-accent">
              Add
            </button>
          </form>
        </div>
      )}
    </li>
  );
}
