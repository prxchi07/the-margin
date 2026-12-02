"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw, X } from "lucide-react";
import { canReloadQuietly, canUpdateOnNavigation, isOldVersionError, reloadOnceFor, type Activity } from "@/lib/appUpdate";
import { anyImportJob } from "@/lib/importJobs";
import { anyUpload } from "@/lib/noteAttachments";
import { isListening } from "@/lib/speech";

const MY_BUILD = process.env.NEXT_PUBLIC_BUILD_ID ?? "";
const CHECK_EVERY_MS = 10 * 60_000;
const CHECK_GAP_MS = 60_000; // at most once a minute, however often you switch tabs
const TRY_EVERY_MS = 15_000;

/** Anything on screen or in progress that a reload would lose. */
function isBusy(): boolean {
  return (
    anyImportJob() || anyUpload() || isListening() ||
    // data-no-reload: a flashcard review, a running timer, setup… (see those components)
    document.querySelector('[data-no-reload], [role="dialog"], .side-panel[data-open="true"]') !== null
  );
}

/*
  Keeps open tabs up to date after a deploy, so nobody needs to hard refresh.
  It asks the server which build is live, and when there's a newer one:
    - your next click to another page loads the new version, or
    - the tab reloads itself once it has been idle, or
    - if you're in the middle of something, a small note lets you choose when.
*/
export default function UpdateWatcher() {
  const pathname = usePathname();
  const [newBuild, setNewBuild] = useState<string | null>(null);
  const [noteClosed, setNoteClosed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [typed, setTyped] = useState(false); // only for the note's wording
  // Refs, not state: these change constantly and shouldn't redraw anything
  const lastActive = useRef(0);
  const lastTyped = useRef(0);
  const typedHere = useRef(false);
  const lastCheck = useRef(0);

  const activity = (): Activity => {
    const now = Date.now();
    return {
      busy: isBusy(),
      typedHere: typedHere.current,
      msSinceTyping: now - lastTyped.current,
      msIdle: now - lastActive.current,
      hidden: document.visibilityState === "hidden",
    };
  };

  // A new page: what was typed on the last one no longer matters
  useEffect(() => {
    typedHere.current = false;
  }, [pathname]);

  const check = useEffectEvent(async () => {
    if (newBuild !== null || Date.now() - lastCheck.current < CHECK_GAP_MS) return;
    lastCheck.current = Date.now();
    try {
      const response = await fetch("/api/version", { cache: "no-store" });
      if (!response.ok) return;
      const { id } = (await response.json()) as { id?: string };
      if (id && id !== MY_BUILD) {
        setNewBuild(id);
        setTyped(typedHere.current);
      }
    } catch {
      // offline: try again later
    }
  });

  const tryQuietReload = useEffectEvent(() => {
    if (newBuild !== null && canReloadQuietly(activity())) reloadOnceFor(newBuild);
  });

  const onClick = useEffectEvent((event: MouseEvent) => {
    if (newBuild === null || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!link || link.target === "_blank" || link.origin !== window.location.origin || link.pathname === window.location.pathname) return;
    if (!canUpdateOnNavigation(activity())) return;
    event.preventDefault(); // instead of the app's own (old-version) navigation…
    event.stopPropagation();
    window.location.assign(link.href); // …load the page fresh from the server
  });

  // An old file is gone from the server: update now, unless that would lose typing (then the note asks)
  const onLoadError = useEffectEvent((error: unknown) => {
    if (!isOldVersionError(error)) return;
    if (!typedHere.current && !isBusy() && reloadOnceFor("missing-file")) return;
    setNewBuild(newBuild ?? "missing-file");
    setTyped(typedHere.current);
  });

  useEffect(() => {
    if (MY_BUILD === "" || process.env.NODE_ENV === "development") return; // the dev server updates pages itself
    lastActive.current = Date.now();
    const active = () => { lastActive.current = Date.now(); };
    const input = () => { lastActive.current = lastTyped.current = Date.now(); typedHere.current = true; };
    const visible = () => { if (document.visibilityState === "visible") { void check(); tryQuietReload(); } };
    const rejected = (event: PromiseRejectionEvent) => onLoadError(event.reason);
    const failed = (event: ErrorEvent) => onLoadError(event.error ?? event.message);
    const clicked = (event: MouseEvent) => onClick(event);

    const activeEvents = ["pointerdown", "keydown", "scroll"] as const;
    activeEvents.forEach((name) => window.addEventListener(name, active, { passive: true, capture: true }));
    document.addEventListener("input", input, true);
    document.addEventListener("visibilitychange", visible);
    document.addEventListener("click", clicked, true); // "capture": before the app's own link handling
    window.addEventListener("focus", visible);
    window.addEventListener("online", visible);
    window.addEventListener("unhandledrejection", rejected);
    window.addEventListener("error", failed);
    const checking = window.setInterval(() => { if (document.visibilityState === "visible") void check(); }, CHECK_EVERY_MS);
    const trying = window.setInterval(() => tryQuietReload(), TRY_EVERY_MS);
    const first = window.setTimeout(() => void check(), 3_000); // after the page has settled
    return () => {
      window.clearTimeout(first);
      activeEvents.forEach((name) => window.removeEventListener(name, active, true));
      document.removeEventListener("input", input, true);
      document.removeEventListener("visibilitychange", visible);
      document.removeEventListener("click", clicked, true);
      window.removeEventListener("focus", visible);
      window.removeEventListener("online", visible);
      window.removeEventListener("unhandledrejection", rejected);
      window.removeEventListener("error", failed);
      window.clearInterval(checking);
      window.clearInterval(trying);
    };
  }, []);

  if (newBuild === null || noteClosed) return null;
  return (
    <div role="status" className="sticky-note fixed bottom-24 left-1/2 z-30 flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-3 px-4 py-2 text-sm md:bottom-5">
      <span>
        A new version is ready. <span className="opacity-80">{typed ? "Save what you're typing first." : "It loads by itself when you change pages."}</span>
      </span>
      <button
        type="button"
        disabled={refreshing}
        onClick={() => {
          setRefreshing(true);
          window.setTimeout(() => window.location.reload(), 1200); // time for pages to finish saving by themselves
        }}
        className="flex items-center gap-1.5 rounded-control bg-accent px-3 py-1.5 text-on-accent disabled:opacity-60"
      >
        <RefreshCw size={14} aria-hidden="true" className={refreshing ? "animate-spin" : ""} /> {refreshing ? "Refreshing…" : "Refresh"}
      </button>
      <button type="button" onClick={() => setNoteClosed(true)} aria-label="Later" className="grid h-6 w-6 place-items-center"><X size={14} aria-hidden="true" /></button>
    </div>
  );
}
