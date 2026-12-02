import { getTemplate, noteTemplates } from "@/config/noteTemplates";
import { newBlock, type PageBlock } from "@/lib/pages";

/*
  Ready-made starting points for a page. The field's note templates (Lab
  record, Case brief…) become starters by themselves, so a new template in
  noteTemplates.ts shows up here too.
*/
export type PageStarter = { id: string; title: string; blocks: () => PageBlock[] };

const general: PageStarter[] = [
  { id: "Lecture notes", title: "Lecture notes", blocks: () => [newBlock("heading", { text: "Key ideas" }), newBlock("list"), newBlock("heading", { text: "Examples" }), newBlock("text"), newBlock("heading", { text: "Questions to ask" }), newBlock("check")] },
  { id: "Revision sheet", title: "Revision sheet", blocks: () => [newBlock("callout", { text: "Exam: " }), newBlock("heading", { text: "Must know" }), newBlock("check"), newBlock("heading", { text: "Often confused" }), newBlock("table", { rows: [{ cells: ["This", "Not this"] }, { cells: ["", ""] }] })] },
  { id: "To-do list", title: "To-do", blocks: () => [newBlock("check"), newBlock("check"), newBlock("check")] },
];

/** Starters for a field: its own templates first, then the general ones. */
export function startersFor(fieldTemplates: string[], logKinds: string[] = []): PageStarter[] {
  const fromTemplates = fieldTemplates
    .filter((id) => id !== "Notes" && noteTemplates.some((template) => template.id === id))
    .map((id) => ({
      id,
      title: id,
      // Each section of the template becomes a heading with an empty line under it
      blocks: () => getTemplate(id).sections.flatMap((section) => [newBlock("heading", { text: section.label }), newBlock("text")]),
    }));
  // A log that adds up its own hours, named after what the field logs ("Clinical posting log")
  const log: PageStarter = {
    id: `${logKinds[0] ?? "Session"} log`,
    title: `${logKinds[0] ?? "Session"} log`,
    blocks: () => [newBlock("table", { total: true, rows: [{ cells: ["Date", "What", "Hours", "Notes"] }, { cells: ["", "", "", ""] }, { cells: ["", "", "", ""] }] }), newBlock("text")],
  };
  return [...fromTemplates, log, ...general];
}
