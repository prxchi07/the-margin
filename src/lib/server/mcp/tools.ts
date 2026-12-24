import "server-only";
import { serverToday } from "@/lib/server/admin";
import { MAX_PAGE_INPUT } from "@/lib/connector";
import {
  addFlashcards, addPage, addTask, getDueFlashcards, getGrades, getOverview, getRevisionPlan, getSyllabus, getTimetable, listSubjects, listTasks,
  searchStudyMaterial, setTaskDone, setTopicDone,
} from "@/lib/server/studyActions";

/*
  The MCP tools The Margin offers to AI apps. Each has:
    - a name and a description (the AI reads these to decide when to use it)
    - an inputSchema (JSON Schema: which arguments it takes)
    - run(uid, args): checks the arguments and calls a study action
  Arguments come from an AI, so they're validated like any user input.
*/

type Args = Record<string, unknown>;

/** Thrown for bad arguments; shown to the AI as a tool error it can fix and retry. */
export class ToolInputError extends Error {}

function text(args: Args, key: string, { required = false, max = 200 } = {}): string {
  const value = args[key];
  if (value === undefined || value === null || value === "") {
    if (required) throw new ToolInputError(`"${key}" is required.`);
    return "";
  }
  if (typeof value !== "string") throw new ToolInputError(`"${key}" must be a string.`);
  if (value.trim().length > max) throw new ToolInputError(`"${key}" is too long (max ${max} characters).`);
  return value.trim();
}

function dateOrNull(args: Args, key: string): string | null {
  const value = text(args, key, { max: 40 }); // allow a bit more, so a wrong format gets the clearer message below
  if (value === "") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new ToolInputError(`"${key}" must be a date like 2026-12-31.`);
  return value;
}

/** A whole number within limits, or the default when it's left out. */
function wholeNumber(args: Args, key: string, fallback: number, max: number): number {
  const value = args[key];
  if (value === undefined || value === null) return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > max) throw new ToolInputError(`"${key}" must be a whole number from 1 to ${max}.`);
  return value;
}

/** true unless the AI says false; anything else is refused, so "false" (text) can't count as true. */
function trueByDefault(args: Args, key: string): boolean {
  const value = args[key];
  if (value === undefined || value === null) return true;
  if (typeof value !== "boolean") throw new ToolInputError(`"${key}" must be true or false.`);
  return value;
}

export type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: object;
  annotations: { readOnlyHint: boolean; destructiveHint: boolean };
  run: (uid: string, args: Args) => Promise<unknown>;
};

const readOnly = { readOnlyHint: true, destructiveHint: false };
const createsOnly = { readOnlyHint: false, destructiveHint: false };
// MCP calls anything that isn't purely "adding" destructive. Saying so lets the AI app ask you first.
const changesData = { readOnlyHint: false, destructiveHint: true };
const noArguments = { type: "object", properties: {}, additionalProperties: false };

export const tools: Tool[] = [
  {
    name: "get_overview",
    title: "Today's overview",
    description:
      "The student's day at a glance: tasks due today or overdue, flashcards due, subjects at or below their attendance minimum, exams in the next 14 days and board items due this week. Start here.",
    inputSchema: noArguments,
    annotations: readOnly,
    run: (uid) => getOverview(uid, serverToday()),
  },
  {
    name: "list_subjects",
    title: "List subjects",
    description: "All subjects with code, credits, attendance (with advice like 'can skip 2'), syllabus progress and next exam.",
    inputSchema: noArguments,
    annotations: readOnly,
    run: (uid) => listSubjects(uid, serverToday()),
  },
  {
    name: "get_syllabus",
    title: "Get a subject's syllabus",
    description: "Units and topics of one subject, each topic marked done or not. Find the subject by name or course code.",
    inputSchema: {
      type: "object",
      properties: { subject: { type: "string", description: "Subject name or code, e.g. 'DBMS' or 'CSE204'" } },
      required: ["subject"],
      additionalProperties: false,
    },
    annotations: readOnly,
    run: (uid, args) => getSyllabus(uid, text(args, "subject", { required: true, max: 100 })),
  },
  {
    name: "list_tasks",
    title: "List tasks",
    description: "The student's open tasks. filter: 'today' (due today or overdue), 'week', 'overdue' or 'all'.",
    inputSchema: {
      type: "object",
      properties: { filter: { type: "string", enum: ["today", "week", "overdue", "all"], default: "today" } },
      additionalProperties: false,
    },
    annotations: readOnly,
    run: (uid, args) => {
      const filter = text(args, "filter", { max: 10 }) || "today";
      if (!["today", "week", "overdue", "all"].includes(filter)) throw new ToolInputError(`"filter" must be today, week, overdue or all.`);
      return listTasks(uid, filter as "today" | "week" | "overdue" | "all", serverToday());
    },
  },
  {
    name: "search_study_material",
    title: "Search notes and syllabus",
    description:
      "Search the student's own notes, syllabus units and reading list. Returns the best-matching passages with their source. Use it before explaining a topic so the answer matches their course.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "What to look for, e.g. 'normalization BCNF'" } },
      required: ["query"],
      additionalProperties: false,
    },
    annotations: readOnly,
    run: (uid, args) => searchStudyMaterial(uid, text(args, "query", { required: true, max: 300 }), serverToday()),
  },
  {
    name: "get_timetable",
    title: "Timetable",
    description: "The weekly class timetable (subject, time, type, room) and today's classes with whether attendance is marked. For attendance percentages use list_subjects.",
    inputSchema: noArguments,
    annotations: readOnly,
    run: (uid) => getTimetable(uid, serverToday()),
  },
  {
    name: "get_grades",
    title: "Marks and grades",
    description:
      "Marks per subject, projected SGPA and CGPA, the SGPA needed for the target CGPA, and what's needed in the remaining assessments for each grade. Use these numbers instead of working them out yourself.",
    inputSchema: noArguments,
    annotations: readOnly,
    run: (uid) => getGrades(uid),
  },
  {
    name: "get_revision_plan",
    title: "Revision plan",
    description: "Which open syllabus topics to study on which day before the coming exams, starting today. Made by the app from exam dates and unticked topics.",
    inputSchema: {
      type: "object",
      properties: { days: { type: "integer", minimum: 1, maximum: 60, default: 7, description: "How many days to show" } },
      additionalProperties: false,
    },
    annotations: readOnly,
    run: (uid, args) => getRevisionPlan(uid, wholeNumber(args, "days", 7, 60), serverToday()),
  },
  {
    name: "get_due_flashcards",
    title: "Flashcards due",
    description:
      "Flashcards due for review, with answers, so you can quiz the student. Ask one front at a time and don't reveal the back until they answer. This is extra practice: it doesn't record a review, so the cards stay due in the app.",
    inputSchema: {
      type: "object",
      properties: {
        deck: { type: "string", description: "Optional deck name; leave out for all decks" },
        limit: { type: "integer", minimum: 1, maximum: 30, default: 10 },
      },
      additionalProperties: false,
    },
    annotations: readOnly,
    run: (uid, args) => getDueFlashcards(uid, text(args, "deck", { max: 80 }), wholeNumber(args, "limit", 10, 30), serverToday()),
  },
  {
    name: "create_task",
    title: "Create a task",
    description: "Add a task to the student's list. Only do this when the student asks for it.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        dueDate: { type: "string", description: "YYYY-MM-DD, optional" },
        priority: { type: "string", enum: ["low", "medium", "high"], default: "medium" },
        subject: { type: "string", description: "Optional subject name" },
      },
      required: ["title"],
      additionalProperties: false,
    },
    annotations: createsOnly,
    run: (uid, args) =>
      addTask(uid, {
        title: text(args, "title", { required: true, max: 200 }),
        dueDate: dateOrNull(args, "dueDate"),
        priority: text(args, "priority", { max: 10 }) || "medium",
        subject: text(args, "subject", { max: 100 }),
      }),
  },
  {
    name: "create_flashcards",
    title: "Create flashcards",
    description:
      "Add question/answer flashcards to a deck (created if it doesn't exist). They join the student's spaced-repetition reviews. Max 30 per call. Only do this when the student asks for it.",
    inputSchema: {
      type: "object",
      properties: {
        deck: { type: "string", description: "Deck name, e.g. 'DBMS'" },
        cards: {
          type: "array",
          maxItems: 30,
          items: {
            type: "object",
            properties: { front: { type: "string" }, back: { type: "string" } },
            required: ["front", "back"],
            additionalProperties: false,
          },
        },
      },
      required: ["deck", "cards"],
      additionalProperties: false,
    },
    annotations: createsOnly,
    run: (uid, args) => {
      const deck = text(args, "deck", { required: true, max: 80 });
      if (!Array.isArray(args.cards) || args.cards.length === 0) throw new ToolInputError(`"cards" must be a non-empty list.`);
      if (args.cards.length > 30) throw new ToolInputError("At most 30 cards per call.");
      const cards = args.cards.map((card, index) => {
        if (card === null || typeof card !== "object") throw new ToolInputError(`Card ${index + 1} must be an object.`);
        return {
          front: text(card as Args, "front", { required: true, max: 300 }),
          back: text(card as Args, "back", { required: true, max: 600 }),
        };
      });
      return addFlashcards(uid, deck, cards, serverToday());
    },
  },
  {
    name: "create_page",
    title: "Create a page",
    description:
      "Save a new page of notes, inside a subject if given. It never changes an existing page. Only do this when the student asks for it.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        content: {
          type: "string",
          maxLength: MAX_PAGE_INPUT,
          description: "One item per line: '# ' heading, '- ' list, '- [ ] ' checklist, '> ' callout, '| a | b |' table rows. No bold, italics or code fences: they'd show as symbols.",
        },
        subject: { type: "string", description: "Optional subject name or code" },
      },
      required: ["title", "content"],
      additionalProperties: false,
    },
    annotations: createsOnly,
    run: (uid, args) =>
      addPage(uid, {
        title: text(args, "title", { required: true, max: 200 }),
        content: text(args, "content", { required: true, max: MAX_PAGE_INPUT }),
        subject: text(args, "subject", { max: 100 }),
      }),
  },
  {
    name: "mark_task_done",
    title: "Mark a task done",
    description:
      "Mark one task done, or not done again with done=false. A repeating task moves to its next date instead, so call this only once for it. Only do this when the student says so.",
    inputSchema: {
      type: "object",
      properties: {
        task: { type: "string", description: "The task's id from list_tasks, or its title" },
        done: { type: "boolean", default: true },
      },
      required: ["task"],
      additionalProperties: false,
    },
    annotations: changesData,
    run: (uid, args) => setTaskDone(uid, text(args, "task", { required: true, max: 200 }), trueByDefault(args, "done"), serverToday()),
  },
  {
    name: "tick_topic",
    title: "Tick a syllabus topic",
    description: "Tick one syllabus topic as covered, or untick it with done=false. Only do this when the student says they've covered it.",
    inputSchema: {
      type: "object",
      properties: {
        subject: { type: "string", description: "Subject name or code" },
        topic: { type: "string", description: "Topic title, from get_syllabus" },
        unit: { type: "string", description: "Optional unit title, if two units have the same topic" },
        done: { type: "boolean", default: true },
      },
      required: ["subject", "topic"],
      additionalProperties: false,
    },
    annotations: changesData,
    run: (uid, args) =>
      setTopicDone(
        uid,
        {
          subject: text(args, "subject", { required: true, max: 100 }),
          topic: text(args, "topic", { required: true, max: 300 }),
          unit: text(args, "unit", { max: 300 }),
        },
        trueByDefault(args, "done"),
      ),
  },
];
