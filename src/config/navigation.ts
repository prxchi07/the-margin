import type { BlockId } from "@/config/fields";

// The list of pages shown in the sidebar (and the bottom bar on phones).
// Keeping it as data, not hard-coded links, means a field profile can switch
// building blocks on/off (e.g. Engineering sees "Practice", Law sees "Readings").

export type NavItem = {
  href: string; // URL of the page
  label: string; // text shown in the sidebar
  shortLabel: string; // shorter text for the phone bottom bar, where space is tight
  onPhoneBar: boolean; // phones only have room for a few tabs; the rest live under "More"
};

// Always shown, in this order. The building blocks are inserted after Flashcards.
const coreBefore: NavItem[] = [
  { href: "/", label: "Dashboard", shortLabel: "Home", onPhoneBar: true },
  { href: "/tasks", label: "Tasks", shortLabel: "Tasks", onPhoneBar: true },
  { href: "/attendance", label: "Attendance", shortLabel: "Attend", onPhoneBar: true },
  { href: "/subjects", label: "Subjects", shortLabel: "Subjects", onPhoneBar: false },
  { href: "/focus", label: "Focus", shortLabel: "Focus", onPhoneBar: false },
  { href: "/flashcards", label: "Flashcards", shortLabel: "Cards", onPhoneBar: true },
];
const coreAfter: NavItem[] = [
  { href: "/assistant", label: "AI assistant", shortLabel: "AI", onPhoneBar: false },
  { href: "/stats", label: "Stats", shortLabel: "Stats", onPhoneBar: false },
  { href: "/settings", label: "Settings", shortLabel: "Settings", onPhoneBar: false },
];

// The 5 building blocks. The board's label is replaced by the field's name for it ("Projects", "Moots"…).
export const blockNavItems: Record<BlockId, NavItem> = {
  notes: { href: "/notes", label: "Notes", shortLabel: "Notes", onPhoneBar: false },
  practice: { href: "/practice", label: "Practice", shortLabel: "Practice", onPhoneBar: false },
  board: { href: "/board", label: "Board", shortLabel: "Board", onPhoneBar: false },
  readings: { href: "/readings", label: "Reading list", shortLabel: "Reading", onPhoneBar: false },
  logbook: { href: "/logbook", label: "Logbook", shortLabel: "Log", onPhoneBar: false },
};
const allBlocks = Object.keys(blockNavItems) as BlockId[];

/** Sidebar items for a field: core pages + that field's building blocks. */
export function navItemsFor(blocks: BlockId[], boardLabel: string): NavItem[] {
  const blockItems = blocks.map((block) =>
    block === "board" ? { ...blockNavItems.board, label: boardLabel, shortLabel: boardLabel } : blockNavItems[block],
  );
  return [...coreBefore, ...blockItems, ...coreAfter];
}

/** Every page (for the More page): your field's blocks first, then the rest. */
export function allNavItemsFor(blocks: BlockId[], boardLabel: string): NavItem[] {
  const others = allBlocks.filter((block) => !blocks.includes(block));
  return navItemsFor([...blocks, ...others], boardLabel);
}

// The extra tab at the end of the phone bar, leading to a page that lists everything
export const moreItem = { href: "/more", shortLabel: "More" };
