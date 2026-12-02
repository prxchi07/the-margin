"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

// "⌘ K quick bar" on Apple devices, "Ctrl K" elsewhere. The server can't know
// which, so it draws "Ctrl" and the browser corrects it.
export default function ShortcutHint() {
  const apple = useSyncExternalStore(noop, isApple, () => false);
  const key = "rounded border border-border px-1";
  return (
    <p data-tour="quickbar" className="px-5 pb-2 text-[11px] text-text-muted">
      <kbd className={key}>{apple ? "⌘" : "Ctrl"}</kbd> <kbd className={key}>K</kbd> quick bar
    </p>
  );
}
