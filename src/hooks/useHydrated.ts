"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * false on the server and while React is matching THIS component to the server's
 * HTML ("hydration"), true afterwards. Parts of the page inside <Suspense> hydrate
 * later than the rest, so each component has to ask for itself.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
