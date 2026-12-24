import type { Card, Deck } from "@/lib/flashcards";
import { DEFAULT_GRADE_SCALE, cgpa, formatGpa, gradeFor, percentSoFar, projectedPercent, remainingWeight, requirementFor, sgpaNeededFor } from "@/lib/grades";
import type { GradeSettings } from "@/lib/grades";
import { newBlock, resizeTable, type PageBlock } from "@/lib/pages";
import { semesterResult } from "@/lib/semesters";
import type { Subject } from "@/lib/subjects";
import { abbreviates } from "@/lib/syllabusMatch";
import type { Topic, Unit } from "@/lib/syllabus";

/*
  Plain logic for the MCP tools (what a connected AI app may see and do).
  No database here, so it's all easy to test. The reading and saving is in
  lib/server/studyActions.ts.
*/

// ---------- finding the thing the AI means ----------

/** Either the one thing that was meant, or a message the AI can act on. */
export type Found<T> = { found: T } | { error: string };

const MAX_LISTED = 10;

/**
 * Find ONE item by name: an exact match first, then "contains".
 * If several fit we never guess, because the tools that use this change data.
 * `T` stands for any type, like a generic method <T> in Java.
 */
export function pickOne<T>(items: T[], query: string, kind: string, nameOf: (item: T) => string): Found<T> {
  const wanted = query.trim().toLowerCase();
  const exact = items.filter((item) => nameOf(item).trim().toLowerCase() === wanted);
  const matches = exact.length > 0 ? exact : items.filter((item) => wanted !== "" && nameOf(item).toLowerCase().includes(wanted));
  if (matches.length === 1) return { found: matches[0] };

  const list = (options: T[]) => options.slice(0, MAX_LISTED).map(nameOf).join("; ") + (options.length > MAX_LISTED ? "; …" : "");
  if (matches.length > 1) return { error: `Several ${kind}s match "${query}": ${list(matches)}. Say which one.` };
  return { error: `No ${kind} matches "${query}". There ${items.length === 0 ? "are none yet" : `is: ${list(items)}`}.` };
}

/** Find a subject by code ("CSE204"), name, part of the name, or initials ("DBMS"). */
export function pickSubject(subjects: Subject[], query: string): Found<Subject> {
  const wanted = query.trim().toLowerCase();
  const byCode = subjects.filter((subject) => subject.code !== "" && subject.code.toLowerCase() === wanted);
  if (byCode.length === 1) return { found: byCode[0] };
  const byName = pickOne(subjects, query, "subject", (subject) => subject.name);
  if ("found" in byName) return byName;
  const byInitials = subjects.filter((subject) => abbreviates(query, subject.name));
  return byInitials.length === 1 ? { found: byInitials[0] } : byName;
}

/** Find a syllabus topic. `unitQuery` narrows it down when two units have a topic with the same title. */
export function pickTopic(units: Unit[], topicQuery: string, unitQuery: string): Found<{ unit: Unit; topic: Topic }> {
  let searched = units;
  if (unitQuery !== "") {
    const unit = pickOne(units, unitQuery, "unit", (u) => u.title);
    if ("error" in unit) return unit;
    searched = [unit.found];
  }
  const topics = searched.flatMap((unit) => unit.topics.map((topic) => ({ unit, topic })));
  const result = pickOne(topics, topicQuery, "topic", ({ topic }) => topic.title);
  // The same title in two units: naming the topics wouldn't help, so ask for the unit
  if ("error" in result && result.error.startsWith("Several")) return { error: `${result.error} You can also give the unit.` };
  return result;
}

// ---------- flashcards ----------

/** Decks in use, and their cards. Decks put away with an old semester don't count. */
export function activeCards(cards: Card[], decks: Deck[]): { decks: Deck[]; cards: Card[] } {
  const archived = new Set(decks.filter((deck) => deck.archivedIn).map((deck) => deck.id));
  return { decks: decks.filter((deck) => !deck.archivedIn), cards: cards.filter((card) => !archived.has(card.deckId)) };
}

// ---------- grades ----------

const round = (value: number) => Math.round(value * 10) / 10;

/** Marks so far, projections, and what's needed in the rest: the same numbers as the Grades page. */
export function gradeReport(subjects: Subject[], settings: GradeSettings) {
  const scale = settings.scale?.length ? settings.scale : DEFAULT_GRADE_SCALE;
  const past = settings.pastSemesters ?? [];
  const { sgpa, credits, missing } = semesterResult(subjects, scale);
  const allCredits = subjects.reduce((sum, subject) => sum + (subject.credits ?? 0), 0);
  const target = settings.targetCgpa ?? null;
  const needed = target === null ? null : sgpaNeededFor(target, past, credits || allCredits);

  return {
    projectedSgpa: formatGpa(sgpa),
    projectedCgpa: formatGpa(cgpa(past, sgpa === null ? null : { sgpa, credits })),
    targetCgpa: target,
    sgpaNeededForTarget: needed === null ? null : needed > 10 ? "not reachable this semester" : formatGpa(needed),
    leftOutOfSgpa: missing, // no credits set, or no marks yet
    subjects: subjects.map((subject) => {
      const assessments = subject.assessments ?? [];
      const soFar = percentSoFar(assessments);
      const projected = projectedPercent(assessments);
      return {
        subject: subject.name,
        credits: subject.credits,
        assessments: assessments.map((a) => ({ name: a.name, scored: a.scored, outOf: a.maxMarks, weight: a.weight })),
        percentSoFar: soFar === null ? null : round(soFar),
        projectedGrade: projected === null ? null : gradeFor(projected, scale).grade,
        // Only useful while something is still to be marked
        neededOnTheRest: remainingWeight(assessments) === 0 ? [] : scale.filter((band) => band.minPercent > 0).map((band) => {
          const requirement = requirementFor(assessments, band.minPercent);
          // Rounded UP: "needs 74.2%" must not become 74.1%, which would just miss the grade
          const needs = requirement.status === "possible" ? `${Math.ceil(requirement.percentOnRest * 10 - 1e-9) / 10}% of the remaining marks` : requirement.status;
          return { grade: band.grade, needs };
        }),
      };
    }),
  };
}

// ---------- pages ----------

export const MAX_PAGE_INPUT = 20_000; // characters per page the AI may send
const isTableRow = (line: string) => line.length > 1 && line.startsWith("|") && line.endsWith("|");
const isTableDivider = (line: string) => isTableRow(line) && /^[|\s:-]+$/.test(line); // |---|:--:|

/**
 * Turn simple Markdown text into page blocks, one block per line:
 * "# " heading, "- " list, "- [ ] " checklist, "> " callout, "| a | b |" table.
 */
export function textToBlocks(content: string): PageBlock[] {
  const blocks: PageBlock[] = [];
  let tableRows: { cells: string[] }[] = [];

  /** A table's rows arrive line by line; add them as one block when the table ends. */
  function finishTable() {
    if (tableRows.length === 0) return;
    const columns = Math.max(...tableRows.map((row) => row.cells.length));
    blocks.push(newBlock("table", { rows: resizeTable(tableRows, tableRows.length, columns) }));
    tableRows = [];
  }

  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (isTableRow(line)) {
      if (!isTableDivider(line)) tableRows.push({ cells: line.slice(1, -1).split("|").map((cell) => cell.trim()) });
      continue;
    }
    finishTable();
    if (line === "") continue;

    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const check = line.match(/^[-*]\s+\[([ xX])\]\s+(.*)$/); // must be tested before "list"
    const list = line.match(/^[-*]\s+(.*)$/);
    const callout = line.match(/^>\s+(.*)$/);
    if (heading) blocks.push(newBlock("heading", { text: heading[1] }));
    else if (check) blocks.push(newBlock("check", { text: check[2], done: check[1] !== " " }));
    else if (list) blocks.push(newBlock("list", { text: list[1] }));
    else if (callout) blocks.push(newBlock("callout", { text: callout[1] }));
    else blocks.push(newBlock("text", { text: line }));
  }
  finishTable();
  return blocks.length === 0 ? [newBlock("text")] : blocks; // a page always has somewhere to type
}
