/*
  When may an open page switch to a new version by itself? Plain rules, so
  they can be tested. The first rule wins over everything: NEVER lose work.
*/
export type Activity = {
  busy: boolean; // an import, upload, dictation, open panel, dialog, review or running timer
  typedHere: boolean; // anything typed since arriving on this page
  msSinceTyping: number;
  msIdle: number; // since the last click, key or scroll
  hidden: boolean; // the tab is in the background
};

const AUTOSAVE_MS = 3_000; // pages save 0.8 s after typing stops; leave plenty
const HIDDEN_IDLE_MS = 30_000;
const VISIBLE_IDLE_MS = 120_000;

/** Reload on its own, without anyone doing anything? */
export function canReloadQuietly(a: Activity): boolean {
  if (a.busy || a.typedHere) return false;
  return a.msIdle >= (a.hidden ? HIDDEN_IDLE_MS : VISIBLE_IDLE_MS);
}

/** Turn this link click into a full page load (which brings the new version)? What's typed here would be left behind anyway. */
export function canUpdateOnNavigation(a: Activity): boolean {
  return !a.busy && a.msSinceTyping >= AUTOSAVE_MS;
}

/** Did this error come from asking for a file of the OLD version, which the server no longer has? */
export function isOldVersionError(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /ChunkLoadError|Loading (CSS )?chunk|Failed to load chunk|dynamically imported module|Importing a module script failed/i.test(text);
}

const TRIED_KEY = "studyhub.reloadedFor";

/**
 * Reload once per version. If the same version already caused a reload and we're
 * still out of date, something else is wrong: don't loop. Returns false then.
 */
export function reloadOnceFor(version: string): boolean {
  try {
    if (sessionStorage.getItem(TRIED_KEY) === version) return false;
    sessionStorage.setItem(TRIED_KEY, version);
  } catch {
    return false; // no storage = no loop protection, so don't reload by ourselves
  }
  window.location.reload();
  return true;
}
