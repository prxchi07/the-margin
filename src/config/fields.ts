/*
  Field profiles — what StudyHub looks like for each field of study.

  This is "config-driven design": instead of building 7 different apps, the
  app reads one of these objects and adjusts names, templates and AI style.
  Adding a field later = adding one more object here (the Open/Closed
  principle: open to extension, closed to modification).

  Most of these settings are used by modules that come in later phases
  (trackers, templated notes, practice logs, AI). They live here now so
  the user's choice is saved from day one.
*/

export type FieldId = "engineering" | "medical" | "commerce" | "management" | "law" | "sciences" | "arts" | "other";

export type FieldProfile = {
  id: FieldId;
  label: string;
  youGet: string; // shown in onboarding: what this choice changes
  trackerLabel: string; // name of the kanban board (Phase 4)
  noteTemplates: string[]; // templated notes (Phase 4)
  practiceKinds: string[]; // practice tracker types (Phase 4)
  aiStyle: string; // how the AI should explain things (Phase 5)
  studyTip: string; // a short tip shown on the dashboard
};

export const fieldProfiles: Record<FieldId, FieldProfile> = {
  engineering: {
    id: "engineering",
    label: "Engineering and tech",
    youGet: "Projects board, coding practice streak, lab files and formula sheets.",
    trackerLabel: "Projects",
    noteTemplates: ["Lab record", "Formula sheet"],
    practiceKinds: ["Coding problems"],
    aiStyle: "Explain with a worked example and, where it helps, short code.",
    studyTip: "Two DSA problems a day adds up to 120 by the end of the semester.",
  },
  medical: {
    id: "medical",
    label: "Medical and health",
    youGet: "Large flashcard decks, diagram cards, MCQ practice and a clinical postings log.",
    trackerLabel: "Postings",
    noteTemplates: ["Case history", "Drug card"],
    practiceKinds: ["MCQs"],
    aiStyle: "Explain with clinical relevance and a memorable mnemonic.",
    studyTip: "Clear your due flashcards before learning new ones — reviews are cheaper than relearning.",
  },
  commerce: {
    id: "commerce",
    label: "Commerce and finance",
    youGet: "Numerical practice tracker, formula and standards sheets, exam attempt planner.",
    trackerLabel: "Assignments",
    noteTemplates: ["Formula sheet", "Standard summary"],
    practiceKinds: ["Numericals"],
    aiStyle: "Explain with a fully worked numerical example.",
    studyTip: "Numericals stick through repetition: redo yesterday's sums before new ones.",
  },
  management: {
    id: "management",
    label: "Management",
    youGet: "Case-study tracker, presentations and group-work board, internship tracker.",
    trackerLabel: "Presentations",
    noteTemplates: ["Case study", "Meeting notes"],
    practiceKinds: ["Case studies"],
    aiStyle: "Explain with real company examples and a clear framework.",
    studyTip: "Summarise each case in three lines: problem, decision, result.",
  },
  law: {
    id: "law",
    label: "Law",
    youGet: "Case-brief template, statutes and sections flashcards, moot court tracker.",
    trackerLabel: "Moots",
    noteTemplates: ["Case brief (IRAC)", "Statute summary"],
    practiceKinds: ["Problem questions"],
    aiStyle: "Explain using IRAC: issue, rule, application, conclusion.",
    studyTip: "Brief every case the day you read it, while the facts are fresh.",
  },
  sciences: {
    id: "sciences",
    label: "Pure sciences",
    youGet: "Formula and derivation cards, lab records and problem sets.",
    trackerLabel: "Lab work",
    noteTemplates: ["Lab record", "Derivation"],
    practiceKinds: ["Problem sets"],
    aiStyle: "Explain step by step, showing each line of a derivation.",
    studyTip: "Re-derive one key result from scratch each week instead of re-reading it.",
  },
  arts: {
    id: "arts",
    label: "Arts and humanities",
    youGet: "Reading list, essay planner (outline → draft → final) and a quotes bank.",
    trackerLabel: "Essays",
    noteTemplates: ["Reading notes", "Essay outline"],
    practiceKinds: ["Readings"],
    aiStyle: "Explain the argument, its context, and who disagrees.",
    studyTip: "Write one line on what each reading argues before moving to the next.",
  },
  other: {
    id: "other",
    label: "Something else",
    youGet: "The standard set: tasks, focus timer, flashcards and a general board.",
    trackerLabel: "Projects",
    noteTemplates: ["Notes"],
    practiceKinds: ["Practice"],
    aiStyle: "Explain simply, with an everyday example.",
    studyTip: "Short daily sessions beat one long cram before the exam.",
  },
};

// The order fields appear in the onboarding grid
export const fieldOrder: FieldId[] = ["engineering", "medical", "commerce", "management", "law", "sciences", "arts", "other"];
