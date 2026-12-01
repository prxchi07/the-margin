"use client";

import Link from "next/link";
import { allNavItemsFor } from "@/config/navigation";
import { fieldProfiles } from "@/config/fields";
import { extrasFor } from "@/config/themes";
import { useProfile } from "@/hooks/useStudyData";

// Every page in one list: the phone bar only has room for a few tabs,
// and the sidebar only shows your field's building blocks.
export default function MoreList() {
  const { profile } = useProfile();
  const field = fieldProfiles[profile.field] ?? fieldProfiles.other;
  const themeNames = extrasFor(profile.theme).navLabels; // same renames as the sidebar (Game: "Quests")
  return (
    <ul className="ruled rounded-card border border-border bg-surface px-4">
      {allNavItemsFor(field.blocks, field.trackerLabel).map((item) => (
        <li key={item.href} className="border-b border-border last:border-b-0">
          <Link href={item.href} className="flex items-center gap-3 py-3 text-sm hover:text-accent">
            <item.icon size={18} strokeWidth={1.75} aria-hidden="true" className="text-text-muted" />
            {themeNames[item.href] ?? item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
