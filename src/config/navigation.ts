import type { LucideIcon } from "lucide-react";
import {
  BookOpen, CalendarCheck, CalendarDays, GraduationCap, Newspaper, QrCode, ChartColumn, ClipboardList, Dumbbell, Ellipsis, FileText, House, Layers,
  Library, ListChecks, NotebookPen, Settings, Sparkles, SquareKanban, Timer,
} from "lucide-react";
import type { BlockId } from "@/config/fields";

// The list of pages shown in the sidebar (and the bottom bar on phones).
// Keeping it as data, not hard-coded links, means a field profile can switch
// building blocks on/off (e.g. Engineering sees "Practice", Law sees "Readings").

export type NavItem = {
  href: string; // URL of the page
  label: string; // text shown in the sidebar
  shortLabel: string; // shorter text for the phone bottom bar, where space is tight
  onPhoneBar: boolean; // phones only have room for a few tabs; the rest live under "More"
  icon: LucideIcon; // an icon component from lucide-react
};

// Always shown, in this order. The building blocks are inserted after Flashcards.
const coreBefore: NavItem[] = [
  { href: "/", label: "Front page", shortLabel: "Today", onPhoneBar: true, icon: House },
  { href: "/tasks", label: "Tasks", shortLabel: "Tasks", onPhoneBar: true, icon: ListChecks },
  { href: "/attendance", label: "Attendance", shortLabel: "Attend", onPhoneBar: true, icon: CalendarCheck },
  { href: "/subjects", label: "Subjects", shortLabel: "Subjects", onPhoneBar: false, icon: BookOpen },
  { href: "/pages", label: "Pages", shortLabel: "Pages", onPhoneBar: false, icon: FileText },
  { href: "/grades", label: "Grades", shortLabel: "Grades", onPhoneBar: false, icon: GraduationCap },
  { href: "/calendar", label: "Calendar", shortLabel: "Calendar", onPhoneBar: false, icon: CalendarDays },
  { href: "/focus", label: "Focus", shortLabel: "Focus", onPhoneBar: false, icon: Timer },
  { href: "/flashcards", label: "Flashcards", shortLabel: "Cards", onPhoneBar: true, icon: Layers },
];
const coreAfter: NavItem[] = [
  { href: "/assistant", label: "AI assistant", shortLabel: "AI", onPhoneBar: false, icon: Sparkles },
  { href: "/stats", label: "Stats", shortLabel: "Stats", onPhoneBar: false, icon: ChartColumn },
  { href: "/settings", label: "Settings", shortLabel: "Settings", onPhoneBar: false, icon: Settings },
];

// The 5 building blocks. The board's label is replaced by the field's name for it ("Projects", "Moots"…).
export const blockNavItems: Record<BlockId, NavItem> = {
  notes: { href: "/notes", label: "Notes", shortLabel: "Notes", onPhoneBar: false, icon: NotebookPen },
  practice: { href: "/practice", label: "Practice", shortLabel: "Practice", onPhoneBar: false, icon: Dumbbell },
  board: { href: "/board", label: "Board", shortLabel: "Board", onPhoneBar: false, icon: SquareKanban },
  readings: { href: "/readings", label: "Reading list", shortLabel: "Reading", onPhoneBar: false, icon: Library },
  logbook: { href: "/logbook", label: "Logbook", shortLabel: "Log", onPhoneBar: false, icon: ClipboardList },
};
const allBlocks = Object.keys(blockNavItems) as BlockId[];

/** Sidebar items for a field: core pages + that field's building blocks. */
export function navItemsFor(blocks: BlockId[], boardLabel: string): NavItem[] {
  const blockItems = blocks.map((block) =>
    block === "board" ? { ...blockNavItems.board, label: boardLabel, shortLabel: boardLabel } : blockNavItems[block],
  );
  return [...coreBefore, ...blockItems, ...coreAfter];
}

// Pages that only appear on the More page (kept out of the sidebar to keep it short)
const moreOnly: NavItem[] = [
  { href: "/weekly", label: "Weekend edition", shortLabel: "Weekly", onPhoneBar: false, icon: Newspaper },
  { href: "/share", label: "Import with a code", shortLabel: "Import", onPhoneBar: false, icon: QrCode },
];

/** Every page (for the More page): your field's blocks first, then the rest. */
export function allNavItemsFor(blocks: BlockId[], boardLabel: string): NavItem[] {
  const others = allBlocks.filter((block) => !blocks.includes(block));
  return [...navItemsFor([...blocks, ...others], boardLabel), ...moreOnly];
}

// The extra tab at the end of the phone bar, leading to a page that lists everything
export const moreItem = { href: "/more", shortLabel: "More", icon: Ellipsis };
