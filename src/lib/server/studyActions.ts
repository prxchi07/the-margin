import "server-only";
import { adminDb } from "./admin";
import type { Subject } from "@/lib/subjects";
import { nextExam } from "@/lib/subjects";
import type { Task, Priority } from "@/lib/tasks";
import { completeTask, createTask, isOverdue, matchesFilter, reopenTask, sortTasks } from "@/lib/tasks";
import type { Card, Deck } from "@/lib/flashcards";
import { createCard, createDeck, dueCards } from "@/lib/flashcards";
import type { BoardItem, Note, Reading } from "@/lib/blocks";
import { boardDueSoon } from "@/lib/blocks";
import type { Profile } from "@/lib/profile";
import { DEFAULT_PROFILE } from "@/lib/profile";
import type { AttendanceRecord } from "@/lib/attendance";
import { attendanceAdvice, effectiveRule, formatPercent, summarize } from "@/lib/attendance";
import { allTopics, progress, toggleTopic } from "@/lib/syllabus";
import { retrieve } from "@/lib/retrieval";
import type { Page } from "@/lib/pages";
import { createPage } from "@/lib/pages";
import type { TimetableSlot } from "@/lib/timetable";
import { DAY_NAMES, SLOT_TYPE_LABELS, formatTime, slotRecordId, slotsOnDate, slotsOnDay } from "@/lib/timetable";
import { DEFAULT_GRADE_SETTINGS, type GradeSettings } from "@/lib/grades";
import { buildPlan } from "@/lib/planner";
import { addDays } from "@/lib/dates";
import { activeCards, gradeReport, pickOne, pickSubject, pickTopic, textToBlocks } from "@/lib/connector";
import { FIRST_SEMESTER, semesterOf } from "@/lib/semesters";
import { buildStudyDocs } from "@/lib/studyContext";

/*
  "Study actions": what an outside AI app may do with YOUR data in The Margin.
  Used by the MCP endpoint. Every function takes the uid that was verified
  from the connector token — never a uid from the request.

  On purpose: READ and CREATE actions, plus two small changes you can undo in
  the app (task done, topic ticked). Nothing here deletes, or rewrites text you
  wrote, so even if an AI is tricked by text it read somewhere ("prompt
  injection"), it can't wipe your data.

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

/** The current semester's subjects (earlier semesters are archived, see lib/semesters.ts). */
async function currentSubjects(uid: string): Promise<Subject[]> {
  const [subjects, settings] = await Promise.all([readCollection<Subject>(uid, "subjects"), adminDb().doc(`users/${uid}/settings/semesters`).get()]);
  const current = (settings.get("current") as string | undefined) ?? FIRST_SEMESTER;
  return subjects.filter((subject) => semesterOf(subject) === current);
}

async function currentTasks(uid: string): Promise<Task[]> {
  return (await readCollection<Task>(uid, "tasks")).filter((task) => !task.archivedIn);
}

/** Decks in use and their cards (decks of past semesters are put away). */
async function currentCards(uid: string) {
  const [cards, decks] = await Promise.all([readCollection<Card>(uid, "cards"), readCollection<Deck>(uid, "decks")]);
  return activeCards(cards, decks);
}

// ------------------------------------------------------------------ read

export async function getOverview(uid: string, today: string) {
  const [profile, subjects, tasks, { cards }, board] = await Promise.all([
    // Promise.all runs these reads at the same time instead of one after another
    readProfile(uid),
    currentSubjects(uid),
    currentTasks(uid),
    currentCards(uid),
    readCollection<BoardItem>(uid, "board"),
  ]);
  const todaysTasks = sortTasks(tasks.filter((task) => matchesFilter(task, "today", today)));
  return {
    today,
    name: profile.name,
    course: profile.course,
    tasksDueToday: todaysTasks.map((task) => ({ title: task.title, dueDate: task.dueDate, overdue: isOverdue(task, today), priority: task.priority })),
    cardsDue: dueCards(cards, today).length,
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
  const match = pickSubject(await currentSubjects(uid), subjectQuery);
  if ("error" in match) return match;
  const subject = match.found;
  return {
    subject: subject.name,
    code: subject.code,
    units: subject.syllabus.units.map((unit) => ({ title: unit.title, topics: unit.topics.map((topic) => ({ title: topic.title, done: topic.done })) })),
  };
}

export async function listTasks(uid: string, filter: "today" | "week" | "overdue" | "all", today: string) {
  const tasks = await currentTasks(uid);
  return sortTasks(tasks.filter((task) => matchesFilter(task, filter, today))).map((task) => ({
    id: task.id,
    title: task.title,
    dueDate: task.dueDate,
    repeats: task.repeat,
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

/** The weekly timetable, plus today's classes with what's been marked. */
export async function getTimetable(uid: string, today: string) {
  const [subjects, allSlots, marked] = await Promise.all([
    currentSubjects(uid),
    readCollection<TimetableSlot>(uid, "timetable"),
    adminDb().collection(`users/${uid}/attendance`).where("date", "==", today).get(), // only today's, not the whole history
  ]);
  const names = new Map(subjects.map((subject) => [subject.id, subject.name]));
  const slots = allSlots.filter((slot) => names.has(slot.subjectId)); // drop classes of past semesters
  const records = new Map(marked.docs.map((doc) => [doc.id, (doc.data() as AttendanceRecord).status]));
  const describe = (slot: TimetableSlot) => ({
    subject: names.get(slot.subjectId),
    time: `${formatTime(slot.start)} to ${formatTime(slot.end)}`,
    type: SLOT_TYPE_LABELS[slot.type],
    room: slot.room,
  });
  return {
    today,
    todaysClasses: slotsOnDate(slots, today).map((slot) => ({ ...describe(slot), attendance: records.get(slotRecordId(today, slot.id)) ?? "not marked" })),
    week: DAY_NAMES.map((day, index) => ({ day, classes: slotsOnDay(slots, index).map(describe) })).filter(({ classes }) => classes.length > 0),
  };
}

export async function getGrades(uid: string) {
  const [subjects, settings] = await Promise.all([currentSubjects(uid), adminDb().doc(`users/${uid}/settings/grades`).get()]);
  return gradeReport(subjects, { ...DEFAULT_GRADE_SETTINGS, ...(settings.data() as Partial<GradeSettings> | undefined) });
}

/** The Calendar page's revision plan for the next `days` days. */
export async function getRevisionPlan(uid: string, days: number, today: string) {
  const [subjects, calendar] = await Promise.all([currentSubjects(uid), adminDb().doc(`users/${uid}/settings/calendar`).get()]);
  const topicsPerDay = (calendar.get("planPerDay") as number | undefined) || 4;
  const plan = buildPlan(subjects, today, topicsPerDay);
  if (plan.examCount === 0) return { note: "No plan: no subject has an exam date in the next 60 days.", days: [] };
  const end = addDays(today, days);
  return {
    topicsPerDay,
    days: plan.days
      .filter((day) => day.date < end)
      .map((day) => ({
        date: day.date,
        topics: day.topics.map((topic) => ({ subject: topic.subjectName, unit: topic.unitTitle, topic: topic.title })),
        reviseForExam: day.revise.map((exam) => `${exam.subjectName} (${exam.examLabel})`),
      })),
    topicsThatDontFit: plan.unscheduled.length,
  };
}

export async function getDueFlashcards(uid: string, deckQuery: string, limit: number, today: string) {
  const { decks, cards } = await currentCards(uid);
  let chosen = decks;
  if (deckQuery !== "") {
    const match = pickOne(decks, deckQuery, "deck", (deck) => deck.name);
    if ("error" in match) return match;
    chosen = [match.found];
  }
  const deckNames = new Map(chosen.map((deck) => [deck.id, deck.name]));
  const due = dueCards(cards.filter((card) => deckNames.has(card.deckId)), today);
  return { totalDue: due.length, cards: due.slice(0, limit).map((card) => ({ deck: deckNames.get(card.deckId), front: card.front, back: card.back })) };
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
  // Never a deck put away with an old semester: the cards would be hidden there
  const decks = (await readCollection<Deck>(uid, "decks")).filter((d) => !d.archivedIn);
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

/** A new page, inside a subject if one is given. */
export async function addPage(uid: string, input: { title: string; content: string; subject: string }) {
  let subjectId: string | null = null;
  let subjectName: string | null = null;
  if (input.subject !== "") {
    const match = pickSubject(await currentSubjects(uid), input.subject);
    if ("error" in match) return match;
    subjectId = match.found.id;
    subjectName = match.found.name;
  }
  const page = createPage({ title: input.title, subjectId, parentId: null, blocks: textToBlocks(input.content) });
  await adminDb().doc(`users/${uid}/pages/${page.id}`).set(page);
  return { created: { title: page.title, subject: subjectName, openAt: `/pages/${page.id}` } };
}

// ------------------------------------------------------------------ change
// Two changes only, both easy to undo in the app. Each one runs in a transaction:
// it reads the newest version and saves in one step, so it can't undo an edit
// you're making in the app at the same moment.

/** Mark a task done, or not done again. Finds it by id or title. */
export async function setTaskDone(uid: string, taskQuery: string, done: boolean, today: string) {
  const candidates = (await currentTasks(uid)).filter((task) => task.done !== done);
  const byId = candidates.find((task) => task.id === taskQuery);
  const match = byId ? { found: byId } : pickOne(candidates, taskQuery, done ? "open task" : "finished task", (task) => task.title);
  if ("error" in match) return match;

  const ref = adminDb().doc(`users/${uid}/tasks/${match.found.id}`);
  return adminDb().runTransaction(async (transaction) => {
    const task = (await transaction.get(ref)).data() as Task | undefined;
    if (!task) return { error: "That task was just deleted." };
    if (task.done === done) return { task: task.title, done };
    const changed = done ? completeTask(task, today) : reopenTask(task);
    transaction.set(ref, changed);
    // A repeating task isn't finished: it moves to its next date (same as in the app)
    if (done && !changed.done) return { task: task.title, done: false, repeats: task.repeat, wasDue: task.dueDate, nextDueDate: changed.dueDate };
    return { task: task.title, done };
  });
}

/** Tick a syllabus topic, or untick it. */
export async function setTopicDone(uid: string, input: { subject: string; topic: string; unit: string }, done: boolean) {
  const subjectMatch = pickSubject(await currentSubjects(uid), input.subject);
  if ("error" in subjectMatch) return subjectMatch;

  const ref = adminDb().doc(`users/${uid}/subjects/${subjectMatch.found.id}`);
  return adminDb().runTransaction(async (transaction) => {
    const subject = (await transaction.get(ref)).data() as Subject | undefined;
    if (!subject) return { error: "That subject was just deleted." };
    const match = pickTopic(subject.syllabus.units, input.topic, input.unit);
    if ("error" in match) return match;
    const { unit, topic } = match.found;
    const syllabus = topic.done === done ? subject.syllabus : toggleTopic(subject.syllabus, unit.id, topic.id);
    // Only this field: saving the whole subject could overwrite the attendance counters
    if (topic.done !== done) transaction.update(ref, { syllabus });
    return { subject: subject.name, unit: unit.title, topic: topic.title, done, syllabusProgress: `${Math.round(progress(allTopics(syllabus)) * 100)}%` };
  });
}
