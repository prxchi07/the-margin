import type { Subject } from "@/lib/subjects";
import type { Syllabus, Topic, Unit } from "@/lib/syllabus";
import { unitsToSyllabus, type ExtractedSubject, type ExtractedUnit } from "@/lib/syllabusImport";

/*
  Importing a syllabus without making duplicates:
    1. matchSubject: which of your subjects is this? (or new, or not sure)
    2. mergeSyllabus: add only what's missing, and keep your ticks
  Plain logic, no UI. Nothing here saves: the person always reviews first.
*/

// ---------- comparing text ----------

const SMALL_WORDS = new Set(["and", "of", "the", "in", "to", "for", "a", "an", "on", "with"]);

/** "Design & Analysis of Algorithms" → ["design", "analysis", "algorithms"] (accents and Hindi letters are kept) */
function words(text: string): string[] {
  return text.toLowerCase().replace(/&/g, " and ").split(/[^\p{L}\p{M}\p{N}+#]+/u).filter((word) => word !== "" && !SMALL_WORDS.has(word));
}
const key = (text: string) => words(text).join(" ");
/** "CSE 204", "cse-204" → "cse204" */
const codeKey = (code: string) => code.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** Only letters and digits, e.g. "D.B.M.S." → "dbms" */
const compact = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Is `short` an abbreviation of `name`? It must use every word's first letter in
 * order, and may take more letters from inside a word: DBMS = D-ata-B-ase M… S…
 */
export function abbreviates(short: string, name: string): boolean {
  const letters = compact(short);
  const parts = words(name);
  if (parts.length < 2 || letters.length < parts.length || letters.length > 8) return false;
  // Try to spell letters[at…] from parts[index…] (recursion: one word per step)
  function spell(at: number, index: number): boolean {
    if (index === parts.length) return at === letters.length;
    const word = parts[index];
    if (letters[at] !== word[0]) return false;
    let next = at + 1;
    if (spell(next, index + 1)) return true; // just the first letter
    for (let i = 1; i < word.length && next < letters.length; i++) {
      if (word[i] !== letters[next]) continue;
      next += 1; // this inner letter is used too
      if (spell(next, index + 1)) return true;
    }
    return false;
  }
  return spell(0, 0);
}

/** How alike two texts are, 0–1: shared words out of all the words. */
function overlap(a: string, b: string): number {
  const [one, two] = [new Set(words(a)), new Set(words(b))];
  if (one.size === 0 || two.size === 0) return 0;
  const shared = [...one].filter((word) => two.has(word)).length;
  return shared / (one.size + two.size - shared);
}

// ---------- which subject is it? ----------

export type SubjectMatch =
  | { kind: "match"; subject: Subject; why: "code" | "name" | "initials" }
  | { kind: "unsure"; candidates: Subject[] }
  | { kind: "new" };

const MIN_INITIALS = 3; // two letters ("CN") fit too many subjects to be sure
const ALIKE = 0.5;

export function matchSubject(subjects: Subject[], found: Pick<ExtractedSubject, "name" | "code">): SubjectMatch {
  const code = codeKey(found.code);
  const decide = (list: Subject[], why: "code" | "name" | "initials"): SubjectMatch =>
    list.length === 1 ? { kind: "match", subject: list[0], why } : { kind: "unsure", candidates: list };

  // 1. The same course code
  const byCode = code === "" ? [] : subjects.filter((s) => codeKey(s.code) === code);
  if (byCode.length > 0) return decide(byCode, "code");
  if (found.name.trim() === "") return subjects.length === 0 ? { kind: "new" } : { kind: "unsure", candidates: [] };

  // Two DIFFERENT codes mean the names can't settle it (a theory course and its lab often share a name)
  const codesDiffer = (s: Subject) => code !== "" && codeKey(s.code) !== "" && codeKey(s.code) !== code;

  // 2. The same name
  const byName = subjects.filter((s) => key(s.name) === key(found.name));
  if (byName.length > 0) return byName.some(codesDiffer) ? { kind: "unsure", candidates: byName } : decide(byName, "name");

  // 3. One is the other's abbreviation
  const byInitials = subjects.filter((s) => abbreviates(s.name, found.name) || abbreviates(found.name, s.name));
  if (byInitials.length > 0) {
    const letters = Math.min(compact(byInitials[0].name).length, compact(found.name).length);
    if (letters < MIN_INITIALS || byInitials.some(codesDiffer)) return { kind: "unsure", candidates: byInitials };
    return decide(byInitials, "initials");
  }

  // 4. Similar, but not the same: ask
  const similar = subjects.filter((s) => overlap(s.name, found.name) >= ALIKE);
  return similar.length > 0 ? { kind: "unsure", candidates: similar } : { kind: "new" };
}

/** A subject name from a file name: "DBMS_Syllabus-2026 (1).pdf" → "DBMS" ("" if nothing useful is left). */
export function nameFromFile(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_\-.()[\]]+/g, " ")
    .replace(/\b(syllabus|course|outline|final|copy|scan|document|doc|img|image|photo|whatsapp|screenshot|sem|semester|\d+)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- adding a syllabus to one that's already there ----------

const ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };

/** "Module II: Normalization" → { number: 2, rest: "Normalization" } */
function splitUnitTitle(title: string): { number: number | null; rest: string } {
  const found = title.match(/^\s*(?:unit|module|chapter|part|section)\s*[-–—:.]?\s*(\d+|[ivx]+)\b\s*[-–—:.)]*\s*(.*)$/i);
  if (!found) return { number: null, rest: title };
  return { number: ROMAN[found[1].toLowerCase()] ?? (Number(found[1]) || null), rest: found[2] };
}

function sameUnit(mine: Unit, theirs: ExtractedUnit): boolean {
  if (key(mine.title) === key(theirs.title)) return true;
  const [a, b] = [splitUnitTitle(mine.title), splitUnitTitle(theirs.title)];
  const bothNumbered = a.number !== null && b.number !== null;
  if (bothNumbered && a.number !== b.number) return false;
  if (key(a.rest) !== "" && key(a.rest) === key(b.rest)) return true;
  // Same number: the same unit if one has no name, or the names or topics are alike
  if (bothNumbered && (key(a.rest) === "" || key(b.rest) === "" || overlap(a.rest, b.rest) >= ALIKE)) return true;
  const mineTopics = new Set(mine.topics.map((topic) => key(topic.title)));
  const shared = theirs.topics.filter((topic) => mineTopics.has(key(topic))).length;
  return theirs.topics.length > 0 && shared / theirs.topics.length >= ALIKE;
}

export type MergeResult = { syllabus: Syllabus; newUnits: number; newTopics: number; alreadyThere: number };

/** Adds missing units and topics. What's already there keeps its place, its ids and its ticks. */
export function mergeSyllabus(existing: Syllabus, incoming: ExtractedUnit[]): MergeResult {
  const units: Unit[] = existing.units.map((unit) => ({ ...unit, topics: [...unit.topics] })); // a copy: never change the original
  let [newUnits, newTopics, alreadyThere] = [0, 0, 0];
  for (const unit of incoming) {
    const mine = units.find((candidate) => sameUnit(candidate, unit));
    if (!mine) {
      // Let the same rules drop topics repeated inside the new unit
      const topics = [...new Map(unit.topics.map((topic) => [key(topic) || topic, topic])).values()];
      units.push(...unitsToSyllabus([{ title: unit.title, topics }]).units);
      newUnits += 1;
      newTopics += topics.length;
      continue;
    }
    for (const title of unit.topics) {
      if (mine.topics.some((topic) => (key(topic.title) || topic.title) === (key(title) || title))) {
        alreadyThere += 1;
      } else {
        const topic: Topic = { id: crypto.randomUUID(), title, done: false };
        mine.topics.push(topic);
        newTopics += 1;
      }
    }
  }
  return { syllabus: { units }, newUnits, newTopics, alreadyThere };
}

/** What to save on an existing subject: the merged syllabus, plus code and credits only where it has none. */
export function importChanges(subject: Subject, found: { code: string; credits: number | null; units: ExtractedUnit[] }): Partial<Subject> {
  return {
    syllabus: mergeSyllabus(subject.syllabus, found.units).syllabus,
    ...(subject.code.trim() === "" && found.code.trim() !== "" ? { code: found.code.trim() } : {}),
    ...(subject.credits === null && found.credits !== null ? { credits: found.credits } : {}),
  };
}
