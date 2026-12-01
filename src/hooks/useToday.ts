"use client";

import { useSyncExternalStore } from "react";
import { todayKey } from "@/lib/dates";

/*
  useToday — today's date key ("YYYY-MM-DD") in the USER's time zone.

  Why a hook instead of calling todayKey() directly?
  - The server doesn't know the user's time zone, and Next.js prerenders
    pages ahead of time, so a date read on the server would be frozen and
    possibly a different day. Next.js refuses to build if we try.
  - So this returns null on the server and the real date in the browser.
  - It re-checks every minute, so an app left open overnight rolls over
    to the new day by itself.
*/

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000); // 60_000 ms = 1 minute (_ is just a digit separator)
  return () => window.clearInterval(timer);
}

export function useToday(): string | null {
  return useSyncExternalStore(
    subscribe,
    todayKey, // browser: the real date. Same string → React knows nothing changed.
    () => null, // server: unknown
  );
}
