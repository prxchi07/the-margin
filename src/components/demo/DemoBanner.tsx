"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiHeaders } from "@/lib/firebase";

/*
  Shown at the top while using a demo (guest) account. "Start my own"
  deletes the demo account and its sample data, then opens Google sign-in.
*/
export default function DemoBanner() {
  const { user, signOutUser, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!user?.isAnonymous) return null;

  async function startOwn() {
    if (!user) return;
    setBusy(true);
    try {
      // Clean up the throwaway demo account (if the server can; otherwise just leave it)
      await fetch("/api/account", { method: "DELETE", headers: await apiHeaders(user, false) });
    } catch {
      // ignore: signing out below is enough for the user
    }
    await signOutUser();
    setBusy(false);
    await signInWithGoogle().catch(() => {}); // the sign-in screen shows any error
  }

  return (
    <div className="sticky-note mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm">
      <p>
        <span className="font-hand text-xl">Demo edition</span> — sample data, dated from today. Nothing here is kept.
      </p>
      <button type="button" onClick={startOwn} disabled={busy} className="rounded-control border border-sticky-text px-3 py-1 font-medium">
        {busy ? "Setting up…" : "Start my own with Google"}
      </button>
    </div>
  );
}
