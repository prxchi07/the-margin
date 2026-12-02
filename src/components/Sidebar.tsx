"use client"; // runs in the browser: it needs to know the current URL to highlight the active section

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useProfile } from "@/hooks/useStudyData";
import { useLook } from "@/hooks/useLook";
import { useSections } from "@/hooks/useSections";
import ShortcutHint from "@/components/command/ShortcutHint";
import AccountMenu from "@/components/auth/AccountMenu";

/*
  The sidebar is the notebook's margin: the app's name in newspaper type, one
  line per SECTION (each has tabs inside, see SectionTabs) and you at the bottom.
*/
export default function Sidebar() {
  const pathname = usePathname(); // e.g. "/tasks"
  const { user } = useAuth();
  const { profile, loading } = useProfile();
  // No menu on the sign-in page or during first-time setup: there's nowhere to go yet
  const hidden = user === null || loading || !profile.onboardingDone;
  const { skin } = useLook();
  const { sections, openAt, sectionOf } = useSections();
  const current = sectionOf(pathname);
  const menu = sections.filter((section) => section.inMenu);

  return (
    <>
      {/* Desktop and tablet: the margin on the left (hidden below the md breakpoint) */}
      <nav aria-label="Main" hidden={hidden} className="sticky top-0 hidden h-screen w-52 shrink-0 flex-col border-r-2 border-margin bg-surface md:flex">
        <Link href="/" className="border-b border-ink px-5 pb-3 pt-5">
          <span className="block font-display text-3xl leading-none">The Margin</span>
          <span className="kicker mt-1 block">your semester, daily</span>
          {/* Your field's objects (a server, a stethoscope, scales…) under the name */}
          <span className="mt-2 flex gap-2" style={{ color: "var(--field-1)" }} aria-hidden="true">
            {skin.motifs.slice(0, 6).map((Icon, i) => <Icon key={i} size={15} strokeWidth={1.6} />)}
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <ul data-tour="menu" className="flex flex-col gap-1.5">
          {menu.map((section) => {
            const Icon = section.icon; // a component stored in a variable must start with a capital letter
            const active = section.id === current?.id;
            return (
              <li key={section.id}>
                <Link
                  data-tour={`section-${section.id}`}
                  href={openAt(section)}
                  transitionTypes={["nav-page"]} // tells the page transition to animate (see app/template.tsx)
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-control px-2 py-2 transition-colors ${active ? "font-medium text-text" : "text-text-muted hover:bg-surface-muted hover:text-text"}`}
                >
                  <Icon size={19} strokeWidth={1.75} aria-hidden="true" className={active ? "text-accent" : ""} />
                  <span className={active ? "highlight" : ""}>{section.label}</span>
                </Link>
              </li>
            );
          })}
          </ul>
        </div>
        <ShortcutHint />
        <AccountMenu />
      </nav>

      {/* Phones: the same sections as icon tabs at the bottom of the screen */}
      <nav aria-label="Main (phone)" hidden={hidden} data-tour="menu-phone" className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t-2 border-margin bg-surface px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden">
        {menu.map((section) => {
          const active = section.id === current?.id;
          return (
            <Link
              key={section.id}
              data-tour={`section-${section.id}-phone`}
              href={openAt(section)}
              transitionTypes={["nav-page"]}
              aria-current={active ? "page" : undefined}
              className={`flex min-w-14 flex-col items-center gap-0.5 rounded-control px-2 py-1 text-[11px] ${active ? "font-medium text-accent" : "text-text-muted"}`}
            >
              <section.icon size={20} strokeWidth={1.75} aria-hidden="true" />
              {section.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
