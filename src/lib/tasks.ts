import { addDays } from "@/lib/dates";

/*
  Task logic — plain functions with no UI.
  Each function takes data in and returns NEW data out; it never changes
  the task it was given. React only re-renders when it gets a new object,
  so "copy and change" ({ ...task, done: true }) is the normal pattern.
*/

// A "union type": priority can only be one of these three strings.
// Similar to an enum in Java/C.
export type Priority = "low" | "medium" | "high";
export type Repeat = "none" | "daily" | "weekly";
export type TaskFilter = "today" | "week" | "overdue" | "all" | "done";

export type Subtask = {
  id: string;
  title: string;
  done: boolean;
};

export type Task = {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
  dueDate: string | null; // "YYYY-MM-DD", or null for "no due date"
  subject: string; // free text for now; links to real subjects in Phase 3
  repeat: Repeat;
  subtasks: Subtask[];
  createdAt: string; // full timestamp (ISO format)
  completedAt: string | null;
  archivedIn?: string; // put away with that semester (hidden from the task lists)
};

// The fields the "add task" form fills in. Pick<> copies just these fields from Task.
export type NewTaskInput = Pick<Task, "title" | "priority" | "dueDate" | "subject" | "repeat">;

export function createTask(input: NewTaskInput): Task {
  return {
    ...input, // "spread": copies every field from input into this object
    id: crypto.randomUUID(), // random unique id, built into browsers
    title: input.title.trim(),
    subject: input.subject.trim(),
    done: false,
    subtasks: [],
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
}

export function createSubtask(title: string): Subtask {
  return { id: crypto.randomUUID(), title: title.trim(), done: false };
}

export function isOverdue(task: Task, today: string): boolean {
  return !task.done && task.dueDate !== null && task.dueDate < today;
}

/** Does this task belong in the chosen filter tab? */
export function matchesFilter(task: Task, filter: TaskFilter, today: string): boolean {
  switch (filter) {
    case "today": // due today, plus anything overdue (it still needs doing today)
      return !task.done && task.dueDate !== null && task.dueDate <= today;
    case "week": // due within the next 7 days, plus overdue
      return !task.done && task.dueDate !== null && task.dueDate <= addDays(today, 6);
    case "overdue":
      return isOverdue(task, today);
    case "all":
      return !task.done;
    case "done":
      return task.done;
  }
}

const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Earliest due date first (no date goes last), then high priority first. */
export function sortTasks(tasks: Task[]): Task[] {
  // [...tasks] makes a copy, because .sort() would otherwise reorder the original array
  return [...tasks].sort((a, b) => {
    if (a.dueDate !== b.dueDate) {
      if (a.dueDate === null) return 1; // a has no date → after b
      if (b.dueDate === null) return -1;
      return a.dueDate < b.dueDate ? -1 : 1;
    }
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });
}

/**
 * Tick a task off.
 * A repeating task isn't marked done — it moves to its next due date
 * (and its subtasks reset), so it shows up again when it's next needed.
 */
export function completeTask(task: Task, today: string): Task {
  if (task.repeat === "none") {
    return { ...task, done: true, completedAt: new Date().toISOString() };
  }

  const stepDays = task.repeat === "daily" ? 1 : 7;
  let nextDue = addDays(task.dueDate ?? today, stepDays); // ?? means "if null, use today"
  // If the task was overdue for a while, skip ahead until the date is in the future
  while (nextDue <= today) {
    nextDue = addDays(nextDue, stepDays);
  }

  return {
    ...task,
    dueDate: nextDue,
    subtasks: task.subtasks.map((subtask) => ({ ...subtask, done: false })),
  };
}

export function reopenTask(task: Task): Task {
  return { ...task, done: false, completedAt: null };
}
