"use client";

import Link from "next/link";
import { allNavItemsFor } from "@/config/navigation";
import { fieldProfiles } from "@/config/fields";
import { useProfile } from "@/hooks/useStudyData";

// Every page in one list: the phone bar only has room for a few tabs,
// and the sidebar only shows your field's building blocks.
export default function MoreList() {
  const { profile } = useProfile();
  const field = fieldProfiles[profile.field] ?? fieldProfiles.other;
  return (
    <ul className="rounded-card border border-border bg-surface px-4">
      {allNavItemsFor(field.blocks, field.trackerLabel).map((item) => (
        <li key={item.href} className="border-b border-border last:border-b-0">
          <Link href={item.href} className="block py-3 text-sm hover:text-accent">
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
