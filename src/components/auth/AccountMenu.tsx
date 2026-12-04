"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChartColumn, ChevronUp, Compass, GraduationCap, LayoutList, LogOut, MessageSquare, QrCode, Settings, Trash2 } from "lucide-react";
import { useProfile } from "@/hooks/useStudyData";
import { startTour } from "@/lib/tourStart";
import { openFeedback } from "@/components/feedback/FeedbackDialog";
import { useAuth } from "./AuthProvider";

const links = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/stats", label: "Progress", icon: ChartColumn },
  { href: "/share", label: "Import with a code", icon: QrCode },
  { href: "/semesters", label: "Semesters", icon: GraduationCap },
  { href: "/trash", label: "Trash", icon: Trash2 },
  { href: "/more", label: "All pages", icon: LayoutList },
];

/** Your name at the bottom of the sidebar; pressing it opens settings and the less-used pages. */
export default function AccountMenu() {
  const { user, signOutUser } = useAuth();
  const { profile } = useProfile();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Close it by clicking anywhere else or pressing Esc
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!user) return null;
  const item = "flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-left text-sm hover:bg-surface-muted";
  return (
    <div ref={box} className="relative border-t border-border p-2">
      {open && (
        <div className="absolute inset-x-2 bottom-full z-20 mb-1 rounded-card border border-ink bg-surface p-1 shadow-lg">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)} className={item}>
              <Icon size={16} aria-hidden="true" /> {label}
            </Link>
          ))}
          <button type="button" onClick={() => { setOpen(false); startTour(); }} className={item}>
            <Compass size={16} aria-hidden="true" /> Take the tour
          </button>
          <button type="button" onClick={() => { setOpen(false); openFeedback(); }} className={item}>
            <MessageSquare size={16} aria-hidden="true" /> Send feedback
          </button>
          <button type="button" onClick={signOutUser} className={`${item} text-text-muted`}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
      <button type="button" data-tour="account" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Your account and settings" className="flex w-full items-center gap-2 rounded-control px-2 py-1.5 text-left hover:bg-surface-muted">
        <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-display text-lg text-on-accent bg-accent">
          {(profile.name || user.displayName || "?").slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">{profile.name || user.displayName || "Signed in"}</span>
        <ChevronUp size={15} aria-hidden="true" className={`text-text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
    </div>
  );
}
