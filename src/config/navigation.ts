import type { LucideIcon } from "lucide-react";
import {
  BookOpen, CalendarCheck, CalendarDays, ChartColumn, Dumbbell, FileText, GraduationCap, House, Layers, Library, ListChecks, Newspaper,
  NotebookPen, PawPrint, QrCode, Settings, Smile, Sparkles, SquareKanban, Timer, Trash2,
} from "lucide-react";
import type { BlockId } from "@/config/fields";

/*
  The menu: a few SECTIONS, each with tabs inside, so it stays short however
  many features there are. A field decides which optional tabs (blocks) it gets.
  Small tools (notepad, AI, mood, pet) are icons on the right: components/side/.
*/

export type NavItem = {
  href: string; // URL of the page
  label: string;
  icon: LucideIcon;
};

export type Section = {
  id: string;
  label: string;
  icon: LucideIcon;
  tabs: NavItem[]; // the first one is where the section opens
  inMenu: boolean; // false = reached from the menu under your name
};

type SectionPlan = Omit<Section, "tabs"> & { tabs: NavItem[]; blocks: BlockId[] }; // blocks = optional tabs, if the field uses them

const blockTabs: Record<BlockId, NavItem> = {
  notes: { href: "/notes", label: "Notes", icon: NotebookPen },
  practice: { href: "/practice", label: "Practice", icon: Dumbbell },
  board: { href: "/board", label: "Board", icon: SquareKanban }, // renamed to the field's word ("Projects", "Moots"…)
  readings: { href: "/readings", label: "Reading list", icon: Library },
};

const plan: SectionPlan[] = [
  { id: "today", label: "Today", icon: House, inMenu: true, tabs: [{ href: "/", label: "Front page", icon: House }], blocks: [] },
  {
    id: "plan", label: "Plan", icon: ListChecks, inMenu: true, blocks: ["board"],
    tabs: [{ href: "/tasks", label: "Tasks", icon: ListChecks }, { href: "/calendar", label: "Calendar", icon: CalendarDays }],
  },
  {
    id: "subjects", label: "Subjects", icon: BookOpen, inMenu: true, blocks: [],
    tabs: [{ href: "/subjects", label: "Subjects", icon: BookOpen }, { href: "/attendance", label: "Attendance", icon: CalendarCheck }, { href: "/grades", label: "Grades", icon: GraduationCap }],
  },
  {
    id: "study", label: "Study", icon: Timer, inMenu: true, blocks: ["practice"],
    tabs: [{ href: "/focus", label: "Focus", icon: Timer }, { href: "/flashcards", label: "Flashcards", icon: Layers }],
  },
  { id: "pages", label: "Pages", icon: FileText, inMenu: true, blocks: ["notes", "readings"], tabs: [{ href: "/pages", label: "Pages", icon: FileText }] },
  {
    id: "progress", label: "Progress", icon: ChartColumn, inMenu: false, blocks: [],
    tabs: [{ href: "/stats", label: "Stats", icon: ChartColumn }, { href: "/weekly", label: "Weekend edition", icon: Newspaper }],
  },
];

// Pages that aren't in a section
const others: NavItem[] = [
  { href: "/assistant", label: "AI assistant", icon: Sparkles },
  { href: "/mood", label: "Mood", icon: Smile },
  { href: "/pet", label: "Pet", icon: PawPrint },
  { href: "/share", label: "Import with a code", icon: QrCode },
  { href: "/semesters", label: "Semesters", icon: GraduationCap },
  { href: "/trash", label: "Trash", icon: Trash2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

const tabFor = (block: BlockId, boardLabel: string): NavItem => (block === "board" ? { ...blockTabs.board, label: boardLabel } : blockTabs[block]);

/** The sections for a field. `rename` = page names changed by the theme (Game calls Tasks "Quests"). */
export function sectionsFor(blocks: BlockId[], boardLabel: string, rename: Record<string, string> = {}): Section[] {
  return plan.map((section) => ({
    id: section.id,
    label: section.label,
    icon: section.icon,
    inMenu: section.inMenu,
    tabs: [...section.tabs, ...section.blocks.filter((block) => blocks.includes(block)).map((block) => tabFor(block, boardLabel))]
      .map((tab) => ({ ...tab, label: rename[tab.href] ?? tab.label })),
  }));
}

/** Is this address the tab itself or a page under it? (/subjects and /subjects/abc, but not /subjects-old) */
export function isUnder(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

/** Every page, for the quick bar and the "All pages" list. Blocks the field doesn't use come last, so nothing is unreachable. */
export function allNavItemsFor(blocks: BlockId[], boardLabel: string): NavItem[] {
  const unused = (Object.keys(blockTabs) as BlockId[]).filter((block) => !blocks.includes(block)).map((block) => tabFor(block, boardLabel));
  return [...sectionsFor(blocks, boardLabel).flatMap((section) => section.tabs), ...others, ...unused];
}
