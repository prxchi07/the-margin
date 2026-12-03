"use client";

import Link from "next/link";
import { allNavItemsFor } from "@/config/navigation";
import { useLook } from "@/hooks/useLook";
import { extrasFor } from "@/config/themes";
import { openFeedback } from "@/components/feedback/FeedbackDialog";
import { ClipboardList, MessageSquare } from "lucide-react";
import { useLogbook, useProfile } from "@/hooks/useStudyData";

// Every page in one list, including tools your field doesn't show as tabs.
export default function MoreList() {
  const { profile } = useProfile();
  const { field } = useLook();
  const themeNames = extrasFor(profile.theme).navLabels; // same renames as the sidebar (Game: "Quests")
  const { entries } = useLogbook(); // the old Logbook page stays reachable if you ever used it
  const items = [...allNavItemsFor(field.blocks, field.trackerLabel), ...(entries.length > 0 ? [{ href: "/logbook", label: "Logbook (old)", icon: ClipboardList }] : [])];
  return (
    <ul className="ruled rounded-card border border-border bg-surface px-4">
      {items.map((item) => (
        <li key={item.href} className="border-b border-border last:border-b-0">
          <Link href={item.href} className="flex items-center gap-3 py-3 text-sm hover:text-accent">
            <item.icon size={18} strokeWidth={1.75} aria-hidden="true" className="text-text-muted" />
            {themeNames[item.href] ?? item.label}
          </Link>
        </li>
      ))}
      <li>
        <button type="button" onClick={openFeedback} className="flex w-full items-center gap-3 py-3 text-left text-sm hover:text-accent">
          <MessageSquare size={18} strokeWidth={1.75} aria-hidden="true" className="text-text-muted" /> Send feedback
        </button>
      </li>
    </ul>
  );
}
