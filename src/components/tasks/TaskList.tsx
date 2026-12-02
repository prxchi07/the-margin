"use client";

import EmptyState from "@/components/ui/EmptyState";
import { useState } from "react";
import { useSubjects, useTasks } from "@/hooks/useStudyData";
import type { NewTaskInput, TaskFilter } from "@/lib/tasks";
import { createTask, matchesFilter, sortTasks } from "@/lib/tasks";
import { useToday } from "@/hooks/useToday";
import AddTaskForm from "./AddTaskForm";
import TaskItem from "./TaskItem";
import { chipClasses } from "@/components/ui/styles";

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
  // Each task is its own Firestore document: saving one task only writes that task.
  const { tasks, loading, saveTask, deleteTask } = useTasks();
  const { subjects } = useSubjects();
  const [filter, setFilter] = useState<TaskFilter>("today");
  const today = useToday(); // null until the page is running in the browser

  function addTask(input: NewTaskInput) {
    saveTask(createTask(input));
  }

  // Until we know the date and the tasks have arrived from Firestore,
  // show a quiet placeholder instead of an empty (wrong) list.
  if (today === null || loading) {
    return <p className="text-sm text-text-muted">Loading your tasks…</p>;
  }

  const visibleTasks = sortTasks(tasks.filter((task) => matchesFilter(task, filter, today)));

  return (
    <>
      <AddTaskForm onAdd={addTask} today={today} subjectNames={subjects.map((s) => s.name).sort()} />

      {/* Filter chips, each with a live count */}
      <div className="mb-4 flex flex-wrap gap-3 border-b border-border" role="tablist" aria-label="Filter tasks">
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
              className={`${chipClasses(isSelected)} ${id === "overdue" && count > 0 && !isSelected ? "text-danger" : ""}`}
            >
              {label} {count}
            </button>
          );
        })}
      </div>

      {/* The list sits on notebook paper, with the red margin line on the left */}
      <div className="rounded-card border border-border border-l-2 border-l-margin bg-surface pl-5 pr-4">
        {visibleTasks.length === 0 ? (
          <EmptyState first={tasks.length === 0}>{emptyMessages[filter]}</EmptyState>
        ) : (
          <ul>
            {visibleTasks.map((task) => (
              // "key" helps React track which row is which when the list changes
              <TaskItem key={task.id} task={task} today={today} onChange={saveTask} onDelete={deleteTask} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
