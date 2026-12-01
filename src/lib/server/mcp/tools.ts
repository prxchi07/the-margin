import "server-only";
import { serverToday } from "@/lib/server/admin";
import { addFlashcards, addTask, getOverview, getSyllabus, listSubjects, listTasks, searchStudyMaterial } from "@/lib/server/studyActions";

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

export const tools: Tool[] = [
  {
    name: "get_overview",
    title: "Today's overview",
    description:
      "The student's day at a glance: tasks due today or overdue, flashcards due, subjects at or below their attendance minimum, exams in the next 14 days and board items due this week. Start here.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: readOnly,
    run: (uid) => getOverview(uid, serverToday()),
  },
  {
    name: "list_subjects",
    title: "List subjects",
    description: "All subjects with code, credits, attendance (with advice like 'can skip 2'), syllabus progress and next exam.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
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
];
