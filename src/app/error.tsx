"use client"; // error pages must be client components

import { useEffect } from "react";
import Link from "next/link";
import { isOldVersionError, reloadOnceFor } from "@/lib/appUpdate";
import { reportError } from "@/lib/reportError";

/*
  Shown when a page crashes. The rest of the app (sidebar) keeps working.
  `retry` tries to draw the page again (some errors are temporary).
*/
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    if (isOldVersionError(error) && reloadOnceFor("missing-file")) return; // the app was updated: just load the new version
    console.error(error);
    reportError(error);
  }, [error]);

  return (
    <div className="mx-auto mt-12 max-w-md text-center">
      <p className="kicker">Stop the press</p>
      <h1 className="mt-1 font-display text-5xl">Something went wrong</h1>
      <p className="mt-3 text-sm text-text-muted">This page hit an error. It&apos;s been noted. Try again, or go back to the front page.</p>
      <div className="mt-5 flex justify-center gap-3">
        <button type="button" onClick={() => retry()} className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent">
          Try again
        </button>
        <Link href="/" className="rounded-control border border-border px-4 py-2 text-sm">
          Front page
        </Link>
      </div>
    </div>
  );
}
