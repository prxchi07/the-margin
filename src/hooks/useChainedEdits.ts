"use client";

import { useCallback, useRef } from "react";

/*
  useChainedEdits — makes quick back-to-back edits build on each other.

  The problem it solves: the page shows `serverValue` from Firestore. After
  you save a change, the new value takes a moment to come back. If you make
  a second change in that moment, it would be built from the OLD value and
  its save would wipe out your first change (a "lost update", like the
  theme bug — but between two of your own quick clicks).

  The fix: remember your latest result. For a short window after your last
  edit, the next edit starts from that result. After the window, it starts
  from the server value again, so changes from your other devices are used.
*/
const WINDOW_MS = 2000;

export function useChainedEdits<T>(serverValue: T) {
  const lastEdit = useRef<{ result: T; at: number } | null>(null);

  /** Apply `change` to the most up-to-date value and return the new value to save. */
  return useCallback(
    (change: (current: T) => T): T => {
      const now = Date.now(); // fine here: this runs in a click handler, not during render
      const recent = lastEdit.current !== null && now - lastEdit.current.at < WINDOW_MS;
      const base = recent && lastEdit.current ? lastEdit.current.result : serverValue;
      const result = change(base);
      lastEdit.current = { result, at: now };
      return result;
    },
    [serverValue],
  );
}
