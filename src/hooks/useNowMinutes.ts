"use client";

import { useSyncExternalStore } from "react";

/*
  useNowMinutes — the time of day in minutes since midnight (9:30 → 570),
  re-checked every minute. Same idea as useToday: null on the server, the
  real value in the browser, and it never reads the clock during render on
  the server (which Next.js forbids).
*/

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
}

function nowMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

export function useNowMinutes(): number | null {
  return useSyncExternalStore(subscribe, nowMinutes, () => null);
}
