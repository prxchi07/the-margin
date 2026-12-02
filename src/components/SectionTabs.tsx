"use client";

import { useEffect, useEffectEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSections } from "@/hooks/useSections";

/** The tabs at the top of a section: Tasks · Calendar · Projects. Hidden where there's only one page. */
export default function SectionTabs() {
  const pathname = usePathname();
  const { sectionOf, remember } = useSections();
  const section = sectionOf(pathname);
  const current = section?.tabs.find((tab) => tab.href === pathname); // only on the tab's own page, not deeper (they have a "back" link)

  const rememberThis = useEffectEvent(() => {
    if (section && current) remember(section, current.href);
  });
  useEffect(() => rememberThis(), [pathname]);

  if (!section || !current || section.tabs.length < 2) return null;
  return (
    <nav aria-label={section.label} className="mb-5 flex gap-1 overflow-x-auto border-b border-border">
      {section.tabs.map((tab) => {
        const active = tab === current;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            transitionTypes={["nav-page"]}
            aria-current={active ? "page" : undefined}
            className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm ${active ? "font-medium text-text" : "border-transparent text-text-muted hover:text-text"}`}
            style={active ? { borderColor: "var(--field-1)" } : undefined}
          >
            <tab.icon size={15} strokeWidth={1.75} aria-hidden="true" /> {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
