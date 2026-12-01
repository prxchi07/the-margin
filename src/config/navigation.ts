// The list of pages shown in the sidebar (and the bottom bar on phones).
// Keeping it as data, not hard-coded links, means that later a field
// profile can switch items on/off or rename them (e.g. "Projects" vs "Moots").

export type NavItem = {
  href: string; // URL of the page
  label: string; // text shown in the sidebar
  shortLabel: string; // shorter text for the phone bottom bar, where space is tight
};

export const navItems: NavItem[] = [
  { href: "/", label: "Dashboard", shortLabel: "Home" },
  { href: "/tasks", label: "Tasks", shortLabel: "Tasks" },
  { href: "/focus", label: "Focus", shortLabel: "Focus" },
  { href: "/flashcards", label: "Flashcards", shortLabel: "Cards" },
  { href: "/settings", label: "Settings", shortLabel: "Settings" },
];
