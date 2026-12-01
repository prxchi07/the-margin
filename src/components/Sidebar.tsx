"use client"; // runs in the browser: it needs to know the current URL to highlight the active page

import Link from "next/link";
import { usePathname } from "next/navigation";
import { moreItem, navItemsFor } from "@/config/navigation";
import { fieldProfiles } from "@/config/fields";
import { extrasFor } from "@/config/themes";
import { useProfile } from "@/hooks/useStudyData";
import AccountMenu from "@/components/auth/AccountMenu";

export default function Sidebar() {
  const pathname = usePathname(); // e.g. "/tasks"
  const { profile } = useProfile();
  const field = fieldProfiles[profile.field] ?? fieldProfiles.other;
  const themeNames = extrasFor(profile.theme).navLabels; // e.g. the Game theme calls Tasks "Quests"
  // Your field decides which tools appear; your theme may rename some of them
  const navItems = navItemsFor(field.blocks, field.trackerLabel).map((item) =>
    themeNames[item.href] ? { ...item, label: themeNames[item.href], shortLabel: themeNames[item.href] } : item,
  );

  // "/" must match exactly, otherwise Dashboard would look active on every page
  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  function linkClasses(href: string) {
    const base = "rounded-control px-3 py-2 text-sm transition-colors";
    return isActive(href)
      ? `${base} bg-accent-soft text-accent font-medium`
      : `${base} text-text-muted hover:bg-surface-muted hover:text-text`;
  }

  return (
    <>
      {/* Desktop and tablet: sidebar on the left (hidden below the md breakpoint) */}
      <nav className="hidden md:flex w-52 shrink-0 flex-col gap-1 border-r border-border bg-surface p-3">
        <p className="mb-4 px-3 text-base font-semibold">StudyHub</p>
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className={linkClasses(item.href)}>
            {item.label}
          </Link>
        ))}
        <AccountMenu />
      </nav>

      {/* Phones: bar fixed to the bottom of the screen */}
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-border bg-surface px-1 py-2 md:hidden">
        {navItems
          .filter((item) => item.onPhoneBar)
          .map((item) => (
            // Short labels and tighter padding so the tabs fit on a narrow phone
            <Link key={item.href} href={item.href} className={`${linkClasses(item.href)} px-2`}>
              {item.shortLabel}
            </Link>
          ))}
        <Link href={moreItem.href} className={`${linkClasses(moreItem.href)} px-2`}>
          {moreItem.shortLabel}
        </Link>
      </nav>
    </>
  );
}
