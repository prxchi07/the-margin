import "server-only";
import { adminDb } from "./admin";
import type { Subject } from "@/lib/subjects";
import { nextExam } from "@/lib/subjects";
import type { Task, Priority } from "@/lib/tasks";
import { createTask, isOverdue, matchesFilter, sortTasks } from "@/lib/tasks";
import type { Card, Deck } from "@/lib/flashcards";
import { createCard, createDeck, isDue } from "@/lib/flashcards";
import type { BoardItem, Note, Reading } from "@/lib/blocks";
import { boardDueSoon } from "@/lib/blocks";
import type { Profile } from "@/lib/profile";
import { DEFAULT_PROFILE } from "@/lib/profile";
import { attendanceAdvice, effectiveRule, formatPercent, summarize } from "@/lib/attendance";
import { allTopics, progress } from "@/lib/syllabus";
import { retrieve } from "@/lib/retrieval";
import type { Page } from "@/lib/pages";
import { FIRST_SEMESTER, semesterOf } from "@/lib/semesters";
import { buildStudyDocs } from "@/lib/studyContext";

/*
  "Study actions": what an outside AI app may do with YOUR data in The Margin.
  Used by the MCP endpoint. Every function takes the uid that was verified
  from the connector token — never a uid from the request.

  On purpose: only READ and CREATE actions. Nothing here deletes or
  overwrites, so even if an AI is tricked by text it read somewhere
  ("prompt injection"), it can't wipe your data.

  The maths reuses the same pure functions as the app (src/lib/), so the
  answers here always match what you see on screen.
*/

async function readCollection<T>(uid: string, name: string): Promise<T[]> {
  const snapshot = await adminDb().collection(`users/${uid}/${name}`).get();
  return snapshot.docs.map((doc) => doc.data() as T);
}

async function readProfile(uid: string): Promise<Profile> {
  const doc = await adminDb().doc(`users/${uid}/settings/profile`).get();
  return { ...DEFAULT_PROFILE, ...(doc.data() as Partial<Profile> | undefined) };
}

function attendanceOf(subject: Subject, profile: Profile) {
  return summarize(subject.attended, subject.totalClasses, effectiveRule(subject.minAttendance, profile.attendanceRule));
}

function subjectSummary(subject: Subject, profile: Profile, today: string) {
  const summary = attendanceOf(subject, profile);
  const topics = allTopics(subject.syllabus);
  const exam = nextExam(subject, today);
  return {
    name: subject.name,
    code: subject.code,
    credits: subject.credits,
    attendance: `${formatPercent(summary.percent)} (${subject.attended}/${subject.totalClasses}, minimum ${summary.rule}%)`,
    attendanceAdvice: attendanceAdvice(summary),
    syllabusProgress: topics.length === 0 ? "no syllabus added" : `${Math.round(progress(topics) * 100)}% of ${topics.length} topics`,
    nextExam: exam ? `${exam.label} on ${exam.date} (${exam.daysLeft} days)` : null,
  };
}

/** Find a subject by name or code (case-insensitive; exact match first, then "contains"). */
function findSubject(subjects: Subject[], query: string): Subject | null {
  const q = query.trim().toLowerCase();
  if (q === "") return null;
  return (
    subjects.find((s) => s.code.toLowerCase() === q || s.name.toLowerCase() === q) ??
    subjects.find((s) => s.name.toLowerCase().includes(q) || (s.code !== "" && s.code.toLowerCase().includes(q))) ??
    null
  );
}

/** The current semester's subjects (earlier semesters are archived, see lib/semesters.ts). */
async function currentSubjects(uid: string): Promise<Subject[]> {
  const [subjects, settings] = await Promise.all([readCollection<Subject>(uid, "subjects"), adminDb().doc(`users/${uid}/settings/semesters`).get()]);
  const current = (settings.get("current") as string | undefined) ?? FIRST_SEMESTER;
  return subjects.filter((subject) => semesterOf(subject) === current);
}

async function currentTasks(uid: string): Promise<Task[]> {
  return (await readCollection<Task>(uid, "tasks")).filter((task) => !task.archivedIn);
}

// ------------------------------------------------------------------ read

export async function getOverview(uid: string, today: string) {
  const [profile, subjects, tasks, cards, board] = await Promise.all([
    // Promise.all runs these reads at the same time instead of one after another
    readProfile(uid),
    currentSubjects(uid),
    currentTasks(uid),
    readCollection<Card>(uid, "cards"),
    readCollection<BoardItem>(uid, "board"),
  ]);
  const todaysTasks = sortTasks(tasks.filter((task) => matchesFilter(task, "today", today)));
  return {
    today,
    name: profile.name,
    course: profile.course,
    tasksDueToday: todaysTasks.map((task) => ({ title: task.title, dueDate: task.dueDate, overdue: isOverdue(task, today), priority: task.priority })),
    cardsDue: cards.filter((card) => isDue(card, today)).length,
    subjectsBelowOrAtMinimum: subjects
      .filter((subject) => {
        const level = attendanceOf(subject, profile).level;
        return level === "low" || level === "edge";
      })
      .map((subject) => subjectSummary(subject, profile, today)),
    examsInNext14Days: subjects
      .map((subject) => ({ subject: subject.name, exam: nextExam(subject, today) }))
      .filter(({ exam }) => exam !== null && exam.daysLeft <= 14)
      .map(({ subject, exam }) => ({ subject, label: exam?.label, date: exam?.date, daysLeft: exam?.daysLeft })),
    boardDueThisWeek: boardDueSoon(board, today, 7).map((item) => ({ title: item.title, dueDate: item.dueDate, status: item.status })),
  };
}

export async function listSubjects(uid: string, today: string) {
  const [profile, subjects] = await Promise.all([readProfile(uid), currentSubjects(uid)]);
  return subjects.sort((a, b) => a.name.localeCompare(b.name)).map((subject) => subjectSummary(subject, profile, today));
}

export async function getSyllabus(uid: string, subjectQuery: string) {
  const subjects = await currentSubjects(uid);
  const subject = findSubject(subjects, subjectQuery);
  if (!subject) return { error: `No subject matches "${subjectQuery}". Subjects: ${subjects.map((s) => s.name).join(", ") || "none yet"}.` };
  return {
    subject: subject.name,
    code: subject.code,
    units: subject.syllabus.units.map((unit) => ({ title: unit.title, topics: unit.topics.map((topic) => ({ title: topic.title, done: topic.done })) })),
  };
}

export async function listTasks(uid: string, filter: "today" | "week" | "overdue" | "all", today: string) {
  const tasks = await currentTasks(uid);
  return sortTasks(tasks.filter((task) => matchesFilter(task, filter, today))).map((task) => ({
    title: task.title,
    dueDate: task.dueDate,
    priority: task.priority,
    subject: task.subject,
    overdue: isOverdue(task, today),
    subtasks: task.subtasks.map((subtask) => ({ title: subtask.title, done: subtask.done })),
  }));
}

/** Search notes, pages, syllabus and reading list (the same BM25 search the in-app assistant uses). */
export async function searchStudyMaterial(uid: string, query: string, today: string) {
  const [subjects, notes, readings, pages] = await Promise.all([
    currentSubjects(uid),
    readCollection<Note>(uid, "notes"),
    readCollection<Reading>(uid, "readings"),
    readCollection<Page>(uid, "pages"),
  ]);
  const docs = buildStudyDocs(subjects, notes, readings, today, pages);
  return retrieve(query, docs, 6).map((chunk) => ({ source: chunk.title, text: chunk.text }));
}

// ------------------------------------------------------------------ create

const PRIORITIES: Priority[] = ["low", "medium", "high"];

export async function addTask(uid: string, input: { title: string; dueDate: string | null; priority: string; subject: string }) {
  const priority = PRIORITIES.includes(input.priority as Priority) ? (input.priority as Priority) : "medium";
  const task = createTask({ title: input.title, dueDate: input.dueDate, priority, subject: input.subject, repeat: "none" });
  await adminDb().doc(`users/${uid}/tasks/${task.id}`).set(task);
  return { created: { title: task.title, dueDate: task.dueDate, priority: task.priority } };
}

/** Add cards to the deck with this name, creating the deck if it doesn't exist. */
export async function addFlashcards(uid: string, deckName: string, cards: { front: string; back: string }[], today: string) {
  const db = adminDb();
  const decks = await readCollection<Deck>(uid, "decks");
  let deck = decks.find((d) => d.name.toLowerCase() === deckName.trim().toLowerCase());
  const createdDeck = !deck;
  if (!deck) {
    deck = createDeck(deckName, "");
    await db.doc(`users/${uid}/decks/${deck.id}`).set(deck);
  }
  // A batch writes all the cards together: either all are saved or none
  const batch = db.batch();
  for (const card of cards) {
    const newCard = createCard(deck.id, card.front, card.back, today);
    batch.set(db.doc(`users/${uid}/cards/${newCard.id}`), newCard);
  }
  await batch.commit();
  return { deck: deck.name, deckCreated: createdDeck, cardsAdded: cards.length };
}
