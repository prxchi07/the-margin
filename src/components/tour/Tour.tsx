"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { tourSteps } from "@/config/tour";
import { useAuth } from "@/components/auth/AuthProvider";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useProfile } from "@/hooks/useStudyData";
import { onStartTour } from "@/lib/tourStart";
import { primaryButton, secondaryButton } from "@/components/ui/styles";

const CARD_WIDTH = 340;
const CARD_HEIGHT = 250; // roughly; only used to keep the card on screen
const GAP = 16;

type Box = { left: number; top: number; width: number; height: number };

/** The first of these targets that's really on screen (hidden ones have no size). */
function findTarget(names: string[]): HTMLElement | null {
  for (const name of names) {
    const element = document.querySelector<HTMLElement>(`[data-tour="${name}"]`);
    if (element && element.getBoundingClientRect().width > 0) return element;
  }
  return null;
}

/** Where the card goes: beside the target, always fully on screen. */
function cardPlace(box: Box | null): React.CSSProperties {
  const width = Math.min(CARD_WIDTH, window.innerWidth - 2 * GAP);
  const clamp = (value: number, max: number) => Math.max(GAP, Math.min(value, max - GAP));
  if (box === null) return { width, left: (window.innerWidth - width) / 2, top: Math.max(GAP, (window.innerHeight - CARD_HEIGHT) / 2) };
  const roomRight = window.innerWidth - (box.left + box.width) > width + 2 * GAP;
  const roomLeft = box.left > width + 2 * GAP;
  if (roomRight || roomLeft) {
    const left = roomRight ? box.left + box.width + GAP : box.left - width - GAP;
    // Low targets: line up the bottoms, so a tall card grows upwards instead of off the screen
    return box.top > window.innerHeight / 2 ? { width, left, bottom: Math.max(GAP, window.innerHeight - box.top - box.height) } : { width, left, top: Math.max(GAP, box.top) };
  }
  // Phones: above the target if it's in the lower half, otherwise below
  const left = (window.innerWidth - width) / 2;
  const inLowerHalf = box.top > window.innerHeight / 2;
  return inLowerHalf ? { width, left, bottom: clamp(window.innerHeight - box.top + GAP, window.innerHeight - CARD_HEIGHT) } : { width, left, top: clamp(box.top + box.height + GAP, window.innerHeight - CARD_HEIGHT) };
}

/** Shown once to new people, and again from the menu under your name. */
export default function Tour() {
  const { profile, loading, updateProfile } = useProfile();
  const { user } = useAuth();
  const [replaying, setReplaying] = useState(false);
  // Also remembered on this device, so Skip closes at once instead of waiting for the database
  const [doneFor, setDoneFor] = useLocalStorage("studyhub.tourDoneFor", "");
  useEffect(() => onStartTour(() => setReplaying(true)), []);

  // tourDone is false only for people who just finished setup; older accounts have no value and aren't interrupted
  const isNew = !loading && profile.onboardingDone && profile.tourDone === false && user !== null && doneFor !== user.uid;
  if (!isNew && !replaying) return null;
  return (
    <TourCards
      onEnd={() => {
        setReplaying(false);
        if (user) setDoneFor(user.uid);
        if (profile.tourDone !== true) updateProfile({ tourDone: true });
      }}
    />
  );
}

function TourCards({ onEnd }: { onEnd: () => void }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState<{ box: Box | null; place: React.CSSProperties } | null>(null); // null = not measured yet
  const dialog = useRef<HTMLDivElement>(null);
  // Decided once, when the tour opens (this only ever runs in the browser)
  const [steps] = useState(() => tourSteps.filter((s) => !s.keyboard || window.innerWidth >= 768));
  const step = steps[index];
  const last = index === steps.length - 1;

  // Measure the thing we're pointing at, now and whenever the window changes
  useEffect(() => {
    const measure = () => {
      const target = findTarget(step.targets);
      const rect = target?.getBoundingClientRect();
      const box = rect ? { left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 } : null;
      setSpot({ box, place: cardPlace(box) });
    };
    const frame = requestAnimationFrame(measure); // after the page has been laid out
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  // Keyboard: the tour has the focus, so a screen reader reads each step
  const measured = spot !== null;
  useEffect(() => {
    if (measured) dialog.current?.focus();
  }, [index, measured]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") onEnd();
    else if (event.key === "ArrowRight" && !last) setIndex(index + 1);
    else if (event.key === "ArrowLeft" && index > 0) setIndex(index - 1);
    else if (event.key === "Tab") {
      // Keep Tab inside the card while the page behind is covered
      const buttons = dialog.current?.querySelectorAll<HTMLElement>("button") ?? [];
      const first = buttons[0];
      const end = buttons[buttons.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialog.current)) { event.preventDefault(); end?.focus(); }
      else if (!event.shiftKey && active === end) { event.preventDefault(); first?.focus(); }
    }
  });
  useEffect(() => {
    const handler = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  if (spot === null) return null;
  return (
    <div className="fixed inset-0 z-50">
      {/* The spotlight: a clear box whose huge shadow darkens everything else */}
      <div aria-hidden="true" className={spot.box ? "tour-spot" : "absolute inset-0 bg-black/55"} style={spot.box ?? undefined} />
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1} className="tour-card absolute rounded-card border border-ink bg-surface p-5 shadow-xl outline-none" style={spot.place}>
        <p className="kicker">{index + 1} of {steps.length}</p>
        <h2 id="tour-title" className="mt-1 font-display text-3xl leading-tight">{step.title}</h2>
        <p id="tour-text" className="mt-2 text-sm">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          {!last && <button type="button" onClick={onEnd} className="mr-auto text-sm text-text-muted hover:text-text">Skip tour</button>}
          {index > 0 && <button type="button" onClick={() => setIndex(index - 1)} className={`${secondaryButton} ${last ? "mr-auto" : ""}`}>Back</button>}
          {last ? (
            <>
              <button type="button" onClick={() => { onEnd(); router.push("/settings"); }} className={secondaryButton}>Open settings</button>
              <button type="button" onClick={onEnd} className={primaryButton}>Done</button>
            </>
          ) : (
            <button type="button" onClick={() => setIndex(index + 1)} className={primaryButton}>{index === 0 ? "Show me" : "Next"}</button>
          )}
        </div>
      </div>
    </div>
  );
}
