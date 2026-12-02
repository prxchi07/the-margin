"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/reportError";

/*
  Last line of defence: shown if the root layout itself crashes. It replaces
  the whole page, so it brings its own <html>/<body> and simple inline
  styles (the app's CSS and theme aren't loaded here).
*/
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f4f0e6", color: "#2b2a27", textAlign: "center", paddingTop: "15vh" }}>
        <title>The Margin — error</title>
        <h1 style={{ fontSize: "2.5rem", fontWeight: 400 }}>Something went wrong</h1>
        <p>The app couldn&apos;t load. Please try again.</p>
        <button type="button" onClick={() => retry()} style={{ padding: "0.5rem 1rem", marginTop: "1rem" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
