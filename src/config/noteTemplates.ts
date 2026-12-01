/*
  Note templates — a template is just a name plus a list of sections.
  A "Case brief (IRAC)" note gets the boxes Facts, Issue, Rule, Application,
  Conclusion; a plain note gets one big box. Field profiles (fields.ts) list
  which templates each field sees first; every template is available to everyone.
*/

export type NoteTemplate = {
  id: string; // also the label shown to the user
  sections: { key: string; label: string; hint: string }[];
};

export const noteTemplates: NoteTemplate[] = [
  { id: "Notes", sections: [{ key: "body", label: "Notes", hint: "Write anything." }] },
  {
    id: "Lab record",
    sections: [
      { key: "aim", label: "Aim", hint: "What the experiment or program sets out to do" },
      { key: "theory", label: "Theory", hint: "The idea or formula behind it" },
      { key: "procedure", label: "Procedure / code", hint: "Steps you followed, or the program" },
      { key: "result", label: "Result", hint: "Output, observations, readings" },
      { key: "conclusion", label: "Conclusion", hint: "What it shows; viva points" },
    ],
  },
  {
    id: "Formula sheet",
    sections: [
      { key: "formulas", label: "Formulas", hint: "One per line: formula — what each symbol means" },
      { key: "when", label: "When to use", hint: "Which kind of question each one solves" },
    ],
  },
  {
    id: "Case history",
    sections: [
      { key: "complaint", label: "Chief complaint", hint: "" },
      { key: "history", label: "History", hint: "Present illness, past history, family history" },
      { key: "examination", label: "Examination", hint: "" },
      { key: "diagnosis", label: "Diagnosis", hint: "Provisional and differential" },
      { key: "plan", label: "Plan", hint: "Investigations and management" },
    ],
  },
  {
    id: "Drug card",
    sections: [
      { key: "class", label: "Class", hint: "" },
      { key: "mechanism", label: "Mechanism", hint: "" },
      { key: "uses", label: "Uses", hint: "" },
      { key: "effects", label: "Side effects", hint: "" },
      { key: "contra", label: "Contraindications", hint: "" },
    ],
  },
  {
    id: "Standard summary",
    sections: [
      { key: "scope", label: "Scope", hint: "Which standard / section, what it covers" },
      { key: "points", label: "Key points", hint: "Recognition, measurement, disclosure" },
      { key: "example", label: "Worked example", hint: "" },
    ],
  },
  {
    id: "Case study",
    sections: [
      { key: "situation", label: "Situation", hint: "Company, context, numbers" },
      { key: "problem", label: "Problem", hint: "The decision to be made" },
      { key: "options", label: "Options", hint: "Alternatives and frameworks used" },
      { key: "decision", label: "Decision and result", hint: "" },
      { key: "lessons", label: "Lessons", hint: "" },
    ],
  },
  {
    id: "Meeting notes",
    sections: [
      { key: "attendees", label: "Who was there", hint: "" },
      { key: "discussed", label: "Discussed", hint: "" },
      { key: "actions", label: "Action items", hint: "Who does what by when" },
    ],
  },
  {
    id: "Case brief (IRAC)",
    sections: [
      { key: "citation", label: "Citation", hint: "Parties, court, year" },
      { key: "facts", label: "Facts", hint: "" },
      { key: "issue", label: "Issue", hint: "The legal question" },
      { key: "rule", label: "Rule", hint: "Law, sections, precedents applied" },
      { key: "application", label: "Application", hint: "How the court applied the rule to the facts" },
      { key: "conclusion", label: "Conclusion", hint: "Holding and ratio" },
    ],
  },
  {
    id: "Statute summary",
    sections: [
      { key: "act", label: "Act and section", hint: "" },
      { key: "text", label: "What it says", hint: "In your own words" },
      { key: "cases", label: "Important cases", hint: "" },
    ],
  },
  {
    id: "Derivation",
    sections: [
      { key: "result", label: "Result", hint: "The final equation" },
      { key: "assumptions", label: "Assumptions", hint: "" },
      { key: "steps", label: "Steps", hint: "One step per line" },
    ],
  },
  {
    id: "Reading notes",
    sections: [
      { key: "source", label: "Source", hint: "Author, title, pages" },
      { key: "argument", label: "Main argument", hint: "In one or two lines" },
      { key: "evidence", label: "Evidence and examples", hint: "" },
      { key: "quotes", label: "Quotes", hint: "With page numbers" },
      { key: "response", label: "My response", hint: "Agree? Who disagrees?" },
    ],
  },
  {
    id: "Essay outline",
    sections: [
      { key: "question", label: "Question", hint: "" },
      { key: "thesis", label: "Thesis", hint: "Your answer in one sentence" },
      { key: "points", label: "Points", hint: "One paragraph idea per line" },
      { key: "sources", label: "Sources", hint: "" },
      { key: "draft", label: "Draft", hint: "" },
    ],
  },
];

/** Find a template by id; unknown ids (e.g. a renamed template) fall back to plain notes. */
export function getTemplate(id: string): NoteTemplate {
  return noteTemplates.find((template) => template.id === id) ?? noteTemplates[0];
}
