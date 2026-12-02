"use client"; // runs in the browser: it needs to know the current URL to highlight the active page

import Link from "next/link";
import { usePathname } from "next/navigation";
import { moreItem, navItemsFor } from "@/config/navigation";
import type { NavItem } from "@/config/navigation";
import { fieldProfiles } from "@/config/fields";
import { extrasFor } from "@/config/themes";
import { skinFor } from "@/config/fieldSkins";
import { useProfile } from "@/hooks/useStudyData";
import ShortcutHint from "@/components/command/ShortcutHint";
import AccountMenu from "@/components/auth/AccountMenu";

/*
  The sidebar is the notebook's margin: the app's name in newspaper type,
  one line per page with an icon, and the red margin line down its edge.
  The current page is marked with a highlighter stroke.
*/
export default function Sidebar() {
  const pathname = usePathname(); // e.g. "/tasks"
  const { profile } = useProfile();
  const field = fieldProfiles[profile.field] ?? fieldProfiles.other;
  const themeNames = extrasFor(profile.theme).navLabels; // e.g. the Game theme calls Tasks "Quests"
  // Your field decides which tools appear; your theme may rename some of them
  const navItems: NavItem[] = navItemsFor(field.blocks, field.trackerLabel).map((item) =>
    themeNames[item.href] ? { ...item, label: themeNames[item.href], shortLabel: themeNames[item.href] } : item,
  );

  // "/" must match exactly, otherwise the front page would look active everywhere
  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  return (
    <>
      {/* Desktop and tablet: the margin on the left (hidden below the md breakpoint) */}
      <nav className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r-2 border-margin bg-surface md:flex">
        <Link href="/" className="border-b border-ink px-5 pb-3 pt-5">
          <span className="block font-display text-3xl leading-none">The Margin</span>
          <span className="kicker mt-1 block">your semester, daily</span>
          {/* Your field's objects (a server, a stethoscope, scales…) under the name */}
          <span className="mt-2 flex gap-2" style={{ color: "var(--field-1)" }} aria-hidden="true">
            {skinFor(profile.field).motifs.slice(0, 6).map((Icon, i) => <Icon key={i} size={15} strokeWidth={1.6} />)}
          </span>
        </Link>
        <ul className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-3">
          {navItems.map((item) => {
            const Icon = item.icon; // a component stored in a variable must start with a capital letter
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  transitionTypes={["nav-page"]} // tells the page transition to animate (see app/template.tsx)
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-control px-2 py-1.5 text-sm transition-colors ${
                    active ? "font-medium text-text" : "text-text-muted hover:bg-surface-muted hover:text-text"
                  }`}
                >
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" className={active ? "text-accent" : ""} />
                  <span className={active ? "highlight" : ""}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <ShortcutHint />
        <AccountMenu />
      </nav>

      {/* Phones: icon tabs fixed to the bottom of the screen */}
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t-2 border-margin bg-surface px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
        {[...navItems.filter((item) => item.onPhoneBar), { ...moreItem, label: "More", onPhoneBar: true }].map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              transitionTypes={["nav-page"]}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-14 flex-col items-center gap-0.5 rounded-control px-2 py-1 text-[11px] ${active ? "font-medium text-accent" : "text-text-muted"}`}
            >
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              {item.shortLabel}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
