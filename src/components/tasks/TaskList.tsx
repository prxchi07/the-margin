"use client";

import { useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { NewTaskInput, Task, TaskFilter } from "@/lib/tasks";
import { createTask, matchesFilter, sortTasks } from "@/lib/tasks";
import { useToday } from "@/hooks/useToday";
import AddTaskForm from "./AddTaskForm";
import TaskItem from "./TaskItem";

// Defined outside the component so it's the same array every render
// (see the note on "fallback" in useLocalStorage).
const NO_TASKS: Task[] = [];

const filters: { id: TaskFilter; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "overdue", label: "Overdue" },
  { id: "all", label: "All" },
  { id: "done", label: "Done" },
];

const emptyMessages: Record<TaskFilter, string> = {
  today: "Nothing due today. Add a task above or check This week.",
  week: "Nothing due in the next 7 days.",
  overdue: "No overdue tasks. Nice.",
  all: "No open tasks. Add your first one above.",
  done: "Tasks you finish will show up here.",
};

export default function TaskList() {
  const [tasks, setTasks] = useLocalStorage<Task[]>("studyhub.tasks", NO_TASKS);
  const [filter, setFilter] = useState<TaskFilter>("today");
  const today = useToday(); // null until the page is running in the browser

  // The list only changes through these three functions,
  // and each one saves a new array (never edits the old one).
  function addTask(input: NewTaskInput) {
    setTasks([...tasks, createTask(input)]);
  }

  function updateTask(updated: Task) {
    setTasks(tasks.map((task) => (task.id === updated.id ? updated : task)));
  }

  function deleteTask(id: string) {
    setTasks(tasks.filter((task) => task.id !== id));
  }

  // Before the browser takes over we don't know the date (or the saved tasks),
  // so show a quiet placeholder for that split second instead of wrong data.
  if (today === null) {
    return <p className="text-sm text-text-muted">Loading your tasks…</p>;
  }

  const visibleTasks = sortTasks(tasks.filter((task) => matchesFilter(task, filter, today)));

  return (
    <>
      <AddTaskForm onAdd={addTask} today={today} />

      {/* Filter chips, each with a live count */}
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter tasks">
        {filters.map(({ id, label }) => {
          const count = tasks.filter((task) => matchesFilter(task, id, today)).length;
          const isSelected = filter === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setFilter(id)}
              className={`rounded-control border px-3 py-1 text-sm ${
                isSelected
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border text-text-muted hover:text-text"
              } ${id === "overdue" && count > 0 && !isSelected ? "text-danger" : ""}`}
            >
              {label} {count}
            </button>
          );
        })}
      </div>

      <div className="rounded-card border border-border bg-surface px-4">
        {visibleTasks.length === 0 ? (
          <p className="py-6 text-center text-sm text-text-muted">{emptyMessages[filter]}</p>
        ) : (
          <ul>
            {visibleTasks.map((task) => (
              // "key" helps React track which row is which when the list changes
              <TaskItem key={task.id} task={task} today={today} onChange={updateTask} onDelete={deleteTask} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
