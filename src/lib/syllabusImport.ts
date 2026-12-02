import type { Syllabus } from "@/lib/syllabus";

/*
  Shared by the server (to check the AI's answer) and the browser (the review
  screen). No secrets and no UI here.

  Rule: NEVER trust AI output as-is. It can return the wrong types, missing
  fields, huge strings or extra junk. cleanExtraction() keeps only what fits
  the expected shape and throws everything else away — just like you'd
  validate user input from a form.
*/

export type ExtractedUnit = { title: string; topics: string[] };

export type ExtractedSubject = {
  name: string;
  code: string;
  credits: number | null;
  units: ExtractedUnit[];
};

// Upper limits, so a strange answer can't flood the app
const LIMITS = { subjects: 20, units: 30, topics: 80, text: 200 };

export const IMPORT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const IMPORT_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx (Word)
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];
// Browsers sometimes report no type at all (often for .heic and .docx), so the
// file name's ending is accepted too. This is only the quick check in the
// browser: the SERVER decides from the file's real bytes (src/lib/fileSignature.ts).
const IMPORT_EXTENSIONS = [".pdf", ".docx", ".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"];
export const IMPORT_ACCEPT = [...IMPORT_FILE_TYPES, ...IMPORT_EXTENSIONS].join(","); // for <input accept="…">
export const IMPORT_TYPES_TEXT = "a PDF, Word file (.docx) or photo (JPG, PNG, WebP, HEIC)";

/** Quick check before uploading: does this look like a file we accept? */
export function looksImportable(file: { type: string; name: string }): boolean {
  const name = file.name.toLowerCase();
  return IMPORT_FILE_TYPES.includes(file.type) || IMPORT_EXTENSIONS.some((ending) => name.endsWith(ending));
}

/** A trimmed string no longer than the limit, or "" if it isn't text (numbers like a code 204 become "204"). */
function cleanText(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, LIMITS.text); // also squashes newlines/double spaces
}

function cleanCredits(value: unknown): number | null {
  const number = typeof value === "string" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number) || number < 0 || number > 20) return null;
  return Math.round(number * 2) / 2; // allow half credits (e.g. 1.5), nothing stranger
}

/**
 * Turn the AI's raw JSON into a safe list of subjects.
 * `unknown` means "could be anything" — TypeScript makes us check before using it.
 */
export function cleanExtraction(raw: unknown): ExtractedSubject[] {
  const list =
    raw !== null && typeof raw === "object" && Array.isArray((raw as { subjects?: unknown }).subjects)
      ? (raw as { subjects: unknown[] }).subjects
      : [];

  const subjects: ExtractedSubject[] = [];
  for (const item of list.slice(0, LIMITS.subjects)) {
    if (item === null || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const name = cleanText(record.name);
    const rawUnits = Array.isArray(record.units) ? record.units : [];
    const units: ExtractedUnit[] = [];
    for (const rawUnit of rawUnits.slice(0, LIMITS.units)) {
      if (rawUnit === null || typeof rawUnit !== "object") continue;
      const unit = rawUnit as Record<string, unknown>;
      const topics = (Array.isArray(unit.topics) ? unit.topics : [])
        .slice(0, LIMITS.topics)
        .map(cleanText)
        .filter((topic) => topic !== "");
      const title = cleanText(unit.title) || `Unit ${units.length + 1}`;
      units.push({ title, topics });
    }

    if (name === "" && units.length === 0) continue; // nothing to import. (With units but no name, the person names it in the review.)
    subjects.push({ name, code: cleanText(record.code), credits: cleanCredits(record.credits), units });
  }
  return subjects;
}

/** Convert reviewed units into the app's syllabus format (with ids and "not done" ticks). */
export function unitsToSyllabus(units: ExtractedUnit[]): Syllabus {
  return {
    units: units.map((unit) => ({
      id: crypto.randomUUID(),
      title: unit.title,
      topics: unit.topics.map((title) => ({ id: crypto.randomUUID(), title, done: false })),
    })),
  };
}

/** Topics are edited in the review screen as one per line; turn that text back into a list. */
export function linesToTopics(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}
