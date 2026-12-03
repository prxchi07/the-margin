"use client";

import { useState } from "react";
import { FirebaseError } from "firebase/app";
import { isFirebaseConfigured, usingEmulators } from "@/lib/firebase";
import { useAuth } from "./AuthProvider";

/*
  Shows the page only to signed-in users; everyone else sees the sign-in
  screen. (Real protection is in firestore.rules — this is the friendly
  front door.)

  The page itself is ALWAYS rendered, just hidden until you're signed in:
  Next.js checks during development that every page can render, and
  dropping it entirely makes that check fail. That's safe because the data
  hooks don't load anything without a signed-in user.
*/
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading, signInWithGoogle, signInAsTestUser } = useAuth();
  const [error, setError] = useState("");
  const [signingIn, setSigningIn] = useState(false);

  const signedIn = isFirebaseConfigured && !loading && user !== null;

  async function handleSignIn() {
    setSigningIn(true);
    setError("");
    try {
      await signInWithGoogle();
    } catch (err) {
      // Closing the pop-up isn't really an error, so stay quiet about it
      const closedByUser = err instanceof FirebaseError && err.code === "auth/popup-closed-by-user";
      if (!closedByUser) {
        // The real reason (e.g. "auth/invalid-api-key") goes to the browser console for debugging
        console.error("Sign-in failed:", err);
        const code = err instanceof FirebaseError ? ` (${err.code})` : "";
        setError(`Couldn't sign in${code}. Try again, or check the browser console for details.`);
      }
    } finally {
      setSigningIn(false); // "finally" runs whether it worked or failed, like in Java
    }
  }

  let notice: React.ReactNode = null;
  if (!isFirebaseConfigured) {
    notice = (
      <div className="mx-auto mt-16 max-w-md rounded-card border border-border bg-surface p-6 text-sm">
        <p className="font-medium">Firebase isn&apos;t set up yet</p>
        <p className="mt-2 text-text-muted">
          Create a <code>.env.local</code> file with your Firebase web config (see PROGRESS.md), then reload.
        </p>
      </div>
    );
  } else if (loading) {
    notice = <p className="mt-16 text-center text-sm text-text-muted">Checking your account…</p>;
  } else if (!user) {
    notice = (
      <div className="mx-auto mt-12 max-w-md rounded-card border border-border border-l-2 border-l-margin bg-surface px-8 pb-8 pt-6 text-center shadow-sm">
        <div className="border-b-[3px] border-double border-ink pb-2">
          <p className="font-display text-6xl leading-none">The Margin</p>
        </div>
        <p className="kicker border-b border-ink py-1">Your semester, printed fresh each day</p>
        <p className="mt-5 font-display text-2xl italic leading-snug">Tasks, attendance, syllabus, flashcards and focus, all on one page.</p>
        <p className="mt-2 font-hand text-xl text-accent">synced across your devices ✓</p>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={signingIn}
          className="mt-6 w-full rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:opacity-90 disabled:opacity-60"
        >
          {signingIn ? "Opening Google…" : "Continue with Google"}
        </button>
        {/* A guest account filled with a sample semester: try it without signing in */}
        <button type="button" onClick={() => signInAsTestUser().catch((err) => setError(`Couldn't start the demo (${(err as { code?: string }).code ?? "error"}).`))} className="mt-3 w-full rounded-control border border-border px-4 py-2 text-sm hover:bg-surface-muted">
          {usingEmulators ? "Emulator: sign in as test user" : "Try the demo, no sign-in"}
        </button>
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
        <a href="/privacy.html" className="mt-4 inline-block text-xs text-text-muted underline">Privacy</a>
      </div>
    );
  }

  return (
    <>
      {notice}
      <div hidden={!signedIn}>{children}</div>
    </>
  );
}
