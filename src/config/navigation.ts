// The list of pages shown in the sidebar (and the bottom bar on phones).
// Keeping it as data, not hard-coded links, means that later a field
// profile can switch items on/off or rename them (e.g. "Projects" vs "Moots").

export type NavItem = {
  href: string; // URL of the page
  label: string; // text shown in the sidebar
  shortLabel: string; // shorter text for the phone bottom bar, where space is tight
  onPhoneBar: boolean; // phones only have room for a few tabs; the rest live under "More"
};

export const navItems: NavItem[] = [
  { href: "/", label: "Dashboard", shortLabel: "Home", onPhoneBar: true },
  { href: "/tasks", label: "Tasks", shortLabel: "Tasks", onPhoneBar: true },
  { href: "/attendance", label: "Attendance", shortLabel: "Attend", onPhoneBar: true },
  { href: "/subjects", label: "Subjects", shortLabel: "Subjects", onPhoneBar: false },
  { href: "/focus", label: "Focus", shortLabel: "Focus", onPhoneBar: false },
  { href: "/flashcards", label: "Flashcards", shortLabel: "Cards", onPhoneBar: true },
  { href: "/settings", label: "Settings", shortLabel: "Settings", onPhoneBar: false },
];

// The extra tab at the end of the phone bar, leading to a page that lists everything
export const moreItem = { href: "/more", shortLabel: "More" };
