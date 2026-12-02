import { addDays, dayOfWeek } from "@/lib/dates";
import { DEFAULT_PROFILE } from "@/lib/profile";
import type { Profile } from "@/lib/profile";

/*
  Sample data for the "Try the demo" account: a realistic B.Tech semester
  with every date counted from TODAY, so the demo never looks stale
  (an exam is always 6 days away, a few tasks are always due).
  Returns plain documents; DemoSeeder writes them in one batch.
*/

export type DemoDoc = { collection: string; id: string; data: Record<string, unknown> };

export function demoProfile(): Profile & { demo: boolean } {
  return {
    ...DEFAULT_PROFILE,
    name: "Demo Student",
    university: "Amity University",
    attendanceRule: 75,
    field: "engineering",
    branch: "aiml",
    course: "B.Tech CSE (AIML)",
    year: "2nd year",
    onboardingDone: true,
    tourDone: false,
    demo: true,
  };
}

const topic = (id: string, title: string, done: boolean) => ({ id, title, done });

export function demoDocs(today: string): DemoDoc[] {
  const d = (offset: number) => addDays(today, offset); // a date relative to today
  const now = `${today}T08:00:00.000Z`;
  const docs: DemoDoc[] = [];
  const add = (collection: string, id: string, data: Record<string, unknown>) => docs.push({ collection, id, data: { id, ...data } });

  // ----- subjects (attendance counters, syllabus, exams, marks) -----
  const subjects = [
    {
      id: "demo-dbms", name: "Database Management Systems", code: "CSE204", attended: 18, totalClasses: 22, exam: 6,
      units: [
        { id: "u1", title: "Unit 1: ER model and normalization", topics: [topic("t1", "ER diagrams", true), topic("t2", "Functional dependencies", true), topic("t3", "BCNF and 3NF", true)] },
        { id: "u2", title: "Unit 2: Transactions", topics: [topic("t4", "ACID properties", false), topic("t5", "Schedules and serializability", false), topic("t6", "Two-phase locking", false)] },
        { id: "u3", title: "Unit 3: Indexing", topics: [topic("t7", "B+ trees", false), topic("t8", "Hashing", false)] },
      ],
      marks: [5, 12, 4, 4],
    },
    {
      id: "demo-os", name: "Operating Systems", code: "CSE206", attended: 16, totalClasses: 21, exam: 13,
      units: [
        { id: "u1", title: "Unit 1: Processes", topics: [topic("t1", "Process states", true), topic("t2", "CPU scheduling", true), topic("t3", "Deadlocks", false)] },
        { id: "u2", title: "Unit 2: Memory", topics: [topic("t4", "Paging", false), topic("t5", "Virtual memory", false)] },
      ],
      marks: [4, 10, 5, null],
    },
    {
      id: "demo-dsa", name: "Data Structures", code: "CSE202", attended: 20, totalClasses: 22, exam: 9,
      units: [{ id: "u1", title: "Unit 1: Trees", topics: [topic("t1", "Binary trees", true), topic("t2", "AVL trees", false), topic("t3", "Heaps", false)] }],
      marks: [5, 14, 5, 5],
    },
    {
      id: "demo-maths", name: "Discrete Mathematics", code: "MAT201", attended: 12, totalClasses: 19, exam: null,
      units: [{ id: "u1", title: "Unit 1: Logic and sets", topics: [topic("t1", "Propositional logic", true), topic("t2", "Relations", false)] }],
      marks: [3, 9, null, null],
    },
  ];
  for (const s of subjects) {
    const names = ["Attendance", "Class test", "Assignment", "Quiz / viva"];
    const max = [5, 15, 5, 5];
    add("subjects", s.id, {
      name: s.name, code: s.code, credits: 4, faculty: "", minAttendance: null,
      attended: s.attended, totalClasses: s.totalClasses, createdAt: now,
      examDates: s.exam === null ? [] : [{ id: "exam", label: "End-term", date: d(s.exam) }],
      syllabus: { units: s.units },
      assessments: [
        ...names.map((name, i) => ({ id: `a${i}`, name, maxMarks: max[i], weight: max[i], scored: s.marks[i] })),
        { id: "a4", name: "End-term", maxMarks: 70, weight: 70, scored: null },
      ],
    });
  }

  // ----- weekly timetable: today's weekday gets two classes that already ended (to mark) -----
  const todayDay = dayOfWeek(today);
  const timetable: [string, number, string, string, string][] = [
    ["demo-dbms", todayDay, "08:00", "09:00", "lecture"],
    ["demo-os", todayDay, "09:00", "10:00", "lecture"],
    ["demo-dsa", (todayDay + 1) % 7, "10:00", "11:00", "lecture"],
    ["demo-maths", (todayDay + 2) % 7, "11:00", "12:00", "tutorial"],
    ["demo-os", (todayDay + 3) % 7, "14:00", "16:00", "lab"],
  ];
  timetable.forEach(([subjectId, day, start, end, type], i) => add("timetable", `demo-slot-${i}`, { subjectId, day, start, end, type, room: `E-${301 + i}` }));

  // ----- tasks -----
  const tasks: [string, number, string][] = [
    ["Revise SQL joins", 0, "high"], ["DBMS quiz prep", 0, "medium"], ["Lab record: experiment 4", -2, "medium"],
    ["Read OS chapter 5", 2, "low"], ["Submit DSA assignment", 3, "high"],
  ];
  tasks.forEach(([title, due, priority], i) =>
    add("tasks", `demo-task-${i}`, { title, done: false, priority, dueDate: d(due), subject: "", repeat: "none", subtasks: [], createdAt: now, completedAt: null }),
  );

  // ----- focus sessions over the last week (a 4-day streak) -----
  const focus: [number, number, string][] = [[0, 50, "Database Management Systems"], [-1, 75, "Operating Systems"], [-2, 40, "Data Structures"], [-3, 60, "Database Management Systems"], [-5, 30, "Discrete Mathematics"]];
  focus.forEach(([day, minutes, subject], i) =>
    add("focusSessions", `demo-focus-${i}`, { dateKey: d(day), endedAt: `${d(day)}T10:00:00.000Z`, minutes, taskId: null, taskTitle: "", subject }),
  );

  // ----- a deck with cards due -----
  add("decks", "demo-deck", { name: "DBMS", subject: "Database Management Systems", createdAt: now });
  const cards: [string, string][] = [
    ["What does ACID stand for?", "Atomicity, Consistency, Isolation, Durability"],
    ["When is a relation in BCNF?", "When every determinant is a candidate key"],
    ["What is a B+ tree leaf?", "A node holding keys and record pointers, linked to the next leaf"],
    ["What does two-phase locking guarantee?", "Conflict-serializable schedules"],
    ["What is a functional dependency X → Y?", "Rows that agree on X also agree on Y"],
  ];
  cards.forEach(([front, back], i) =>
    add("cards", `demo-card-${i}`, { deckId: "demo-deck", front, back, createdAt: now, lastReviewedAt: null, ease: 2.5, intervalDays: 0, reps: 0, lapses: 0, dueDate: today }),
  );
  add("reviewDays", d(-1), { reviews: 14, remembered: 11 });

  // ----- building blocks -----
  add("notes", "demo-note", {
    template: "Lab record", title: "Experiment 3: Stack using arrays", subjectId: "demo-dsa", createdAt: now, updatedAt: now,
    sections: { aim: "Implement push and pop on a fixed-size stack", theory: "LIFO: last in, first out", procedure: "", result: "Works for 5 test cases", conclusion: "Overflow when top == size - 1" },
  });
  add("pages", "demo-page", {
    title: "Normalization in one page", subjectId: "demo-dbms", parentId: null, createdAt: now, updatedAt: now,
    blocks: [
      { id: "b1", type: "callout", text: "Ask of every table: does each column depend on the key, the whole key, and nothing but the key?" },
      { id: "b2", type: "heading", text: "The normal forms" },
      { id: "b3", type: "table", text: "", rows: [{ cells: ["Form", "Rule"] }, { cells: ["2NF", "No partial dependency"] }, { cells: ["3NF", "No transitive dependency"] }] },
      { id: "b4", type: "check", text: "Solve two BCNF problems", done: false },
    ],
  });
  add("board", "demo-board", { title: "Mini project: library system", status: "doing", dueDate: d(2), subjectId: "demo-dbms", link: "", notes: "", order: 0, createdAt: now });
  add("readings", "demo-reading", { title: "Database System Concepts", author: "Silberschatz", kind: "book", status: "reading", subjectId: "demo-dbms", link: "", notes: "", createdAt: now });
  add("practice", "demo-practice", { kind: "Coding problems", date: d(-1), count: 4, correct: 3, subjectId: "demo-dsa", note: "LeetCode trees", createdAt: now });

  // ----- settings (no "scale" in grades: the default scale is used; Firestore rejects undefined values) -----
  add("settings", "grades", { pastSemesters: [{ id: "s1", label: "Semester 1", sgpa: 8.6, credits: 22 }, { id: "s2", label: "Semester 2", sgpa: 8.9, credits: 24 }], targetCgpa: 9 });
  add("settings", "calendar", { holidays: [{ id: "h1", date: d(10), label: "University holiday" }], planPerDay: 4 });
  return docs;
}
