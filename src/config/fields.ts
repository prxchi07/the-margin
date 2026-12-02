/*
  Field profiles — what The Margin looks like for each field of study.

  This is "config-driven design": instead of building 7 different apps, the
  app reads one of these objects and adjusts names, templates and AI style.
  Adding a field later = adding one more object here (the Open/Closed
  principle: open to extension, closed to modification).

  Used by: the sidebar (which building blocks to show), the board, notes,
  practice and page starters (names and templates), the dashboard tip and
  the AI assistant (aiStyle).
*/

export type FieldId = "engineering" | "medical" | "commerce" | "management" | "law" | "sciences" | "arts" | "other";

// The 4 optional "building blocks" (Phase 4). Each field switches on the ones it needs.
export type BlockId = "notes" | "practice" | "board" | "readings";

export type FieldProfile = {
  id: FieldId;
  label: string;
  youGet: string; // shown in onboarding: what this choice changes
  blocks: BlockId[]; // building blocks shown in the sidebar for this field (all stay reachable from "More")
  trackerLabel: string; // name of the kanban board
  noteTemplates: string[]; // ids of templates in src/config/noteTemplates.ts (first one is the default)
  practiceKinds: string[]; // practice tracker types
  logKinds: string[]; // what this field logs with hours (names the "log" page starter)
  aiStyle: string; // how the AI should explain things (Phase 5)
  studyTip: string; // a short tip shown on the dashboard
};

export const fieldProfiles: Record<FieldId, FieldProfile> = {
  engineering: {
    id: "engineering",
    label: "Engineering and tech",
    youGet: "Projects board, coding practice streak, lab files and formula sheets.",
    blocks: ["notes", "practice", "board"],
    trackerLabel: "Projects",
    noteTemplates: ["Lab record", "Formula sheet"],
    practiceKinds: ["Coding problems"],
    logKinds: ["Lab session", "Workshop"],
    aiStyle: "Explain with a worked example and, where it helps, short code.",
    studyTip: "Two DSA problems a day adds up to 120 by the end of the semester.",
  },
  medical: {
    id: "medical",
    label: "Medical and health",
    youGet: "Large flashcard decks, diagram cards, MCQ practice and a clinical postings log.",
    blocks: ["notes", "practice"],
    trackerLabel: "Postings",
    noteTemplates: ["Case history", "Drug card"],
    practiceKinds: ["MCQs"],
    logKinds: ["Clinical posting", "Ward round", "Procedure observed"],
    aiStyle: "Explain with clinical relevance and a memorable mnemonic.",
    studyTip: "Clear your due flashcards before learning new ones — reviews are cheaper than relearning.",
  },
  commerce: {
    id: "commerce",
    label: "Commerce and finance",
    youGet: "Numerical practice tracker, formula and standards sheets, exam attempt planner.",
    blocks: ["notes", "practice", "board"],
    trackerLabel: "Assignments",
    noteTemplates: ["Formula sheet", "Standard summary"],
    practiceKinds: ["Numericals"],
    logKinds: ["Internship day", "Audit visit"],
    aiStyle: "Explain with a fully worked numerical example.",
    studyTip: "Numericals stick through repetition: redo yesterday's sums before new ones.",
  },
  management: {
    id: "management",
    label: "Management",
    youGet: "Case-study tracker, presentations and group-work board, internship tracker.",
    blocks: ["notes", "board", "readings"],
    trackerLabel: "Presentations",
    noteTemplates: ["Case study", "Meeting notes"],
    practiceKinds: ["Case studies"],
    logKinds: ["Internship day", "Group meeting"],
    aiStyle: "Explain with real company examples and a clear framework.",
    studyTip: "Summarise each case in three lines: problem, decision, result.",
  },
  law: {
    id: "law",
    label: "Law",
    youGet: "Case-brief template, statutes and sections flashcards, moot court tracker.",
    blocks: ["notes", "readings", "board"],
    trackerLabel: "Moots",
    noteTemplates: ["Case brief (IRAC)", "Statute summary"],
    practiceKinds: ["Problem questions"],
    logKinds: ["Court visit", "Moot practice"],
    aiStyle: "Explain using IRAC: issue, rule, application, conclusion.",
    studyTip: "Brief every case the day you read it, while the facts are fresh.",
  },
  sciences: {
    id: "sciences",
    label: "Pure sciences",
    youGet: "Formula and derivation cards, lab records and problem sets.",
    blocks: ["notes", "practice"],
    trackerLabel: "Lab work",
    noteTemplates: ["Lab record", "Derivation"],
    practiceKinds: ["Problem sets"],
    logKinds: ["Lab session", "Field work"],
    aiStyle: "Explain step by step, showing each line of a derivation.",
    studyTip: "Re-derive one key result from scratch each week instead of re-reading it.",
  },
  arts: {
    id: "arts",
    label: "Arts and humanities",
    youGet: "Reading list, essay planner (outline → draft → final) and a quotes bank.",
    blocks: ["notes", "readings", "board"],
    trackerLabel: "Essays",
    noteTemplates: ["Reading notes", "Essay outline"],
    practiceKinds: ["Readings"],
    logKinds: ["Library session", "Field visit"],
    aiStyle: "Explain the argument, its context, and who disagrees.",
    studyTip: "Write one line on what each reading argues before moving to the next.",
  },
  other: {
    id: "other",
    label: "Something else",
    youGet: "The standard set: tasks, focus timer, flashcards and a general board.",
    blocks: ["notes", "board", "practice"],
    trackerLabel: "Projects",
    noteTemplates: ["Notes"],
    practiceKinds: ["Practice"],
    logKinds: ["Session"],
    aiStyle: "Explain simply, with an everyday example.",
    studyTip: "Short daily sessions beat one long cram before the exam.",
  },
};

// The order fields appear in the onboarding grid
export const fieldOrder: FieldId[] = ["engineering", "medical", "commerce", "management", "law", "sciences", "arts", "other"];
