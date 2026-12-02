"use client";

import { extrasFor } from "@/config/themes";
import { isUnder, sectionsFor, type Section } from "@/config/navigation";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useLook } from "@/hooks/useLook";
import { useProfile } from "@/hooks/useStudyData";

const NO_TABS: Record<string, string> = {}; // a constant, so it's the same object every time (see useLocalStorage)

/** Your sections, and the tab each one last showed on this device. */
export function useSections() {
  const { profile } = useProfile();
  const { field } = useLook();
  const [lastTabs, setLastTabs] = useLocalStorage<Record<string, string>>("studyhub.lastTab", NO_TABS);
  const sections = sectionsFor(field.blocks, field.trackerLabel, extrasFor(profile.theme).navLabels);

  /** Where a section's menu link goes: the tab you used last, if it's still there. */
  const openAt = (section: Section) => section.tabs.find((tab) => tab.href === lastTabs[section.id])?.href ?? section.tabs[0].href;
  const sectionOf = (pathname: string) => sections.find((section) => section.tabs.some((tab) => isUnder(pathname, tab.href))) ?? null;
  const remember = (section: Section, href: string) => {
    if (lastTabs[section.id] !== href) setLastTabs({ ...lastTabs, [section.id]: href });
  };
  return { sections, openAt, sectionOf, remember };
}
