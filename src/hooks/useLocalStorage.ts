"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

/*
  useLocalStorage — keep a value in the browser's localStorage and re-render
  the component whenever it changes.

  Why not just useState + useEffect?
  localStorage only exists in the browser, but Next.js first renders pages on
  the server. useSyncExternalStore is React's built-in way to read from an
  outside data source safely: on the server (and during the first browser
  render) it uses getServerSnapshot, then switches to the real stored value.
  This avoids "hydration mismatch" errors (server HTML ≠ browser HTML).

  It works like the Observer pattern: components "subscribe" to storage and
  get notified when it changes.
*/

// Our own event name, fired whenever this app writes to localStorage.
// (The browser's built-in "storage" event only fires for OTHER tabs.)
const CHANGE_EVENT = "studyhub-storage-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange); // changes from other tabs
  window.addEventListener(CHANGE_EVENT, onChange); // changes from this tab
  // React calls this returned function to unsubscribe when the component goes away
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/**
 * @param key      the localStorage key, e.g. "studyhub.tasks"
 * @param fallback value used when nothing is stored yet. Pass a constant
 *                 defined outside the component (not a new [] each render).
 *
 * <T> makes this a generic function — like a template in C++ or generics in
 * Java: the same hook works for Task[], FocusSession[], Card[]…
 */
export function useLocalStorage<T>(key: string, fallback: T) {
  // We read the raw string (not the parsed object): a string with the same
  // text counts as "unchanged", so React doesn't re-render needlessly.
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key), // browser: the real value
    () => null, // server: there is no localStorage, act as if empty
  );

  // Turn the stored text back into an object, only when the text changes.
  const value = useMemo<T>(() => {
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback; // stored text was corrupted — start fresh instead of crashing
    }
  }, [raw, fallback]);

  const setValue = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage can be full or blocked (e.g. some private windows).
        console.warn(`Could not save "${key}" to localStorage.`);
      }
      window.dispatchEvent(new Event(CHANGE_EVENT)); // tell subscribers to re-read
    },
    [key],
  );

  // "as const" makes this a fixed pair [value, setValue], like useState returns
  return [value, setValue] as const;
}
