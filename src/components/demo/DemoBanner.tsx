"use client";

import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";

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
    await signOutUser(); // also deletes the demo account
    setBusy(false);
    await signInWithGoogle().catch(() => {}); // the sign-in screen shows any error
  }

  return (
    <div className="sticky-note mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-sm">
      <p>
        <span className="font-hand text-xl">Demo edition</span> — sample data, dated from today. It&apos;s deleted after you leave.
      </p>
      <button type="button" onClick={startOwn} disabled={busy} className="rounded-control border border-sticky-text px-3 py-1 font-medium">
        {busy ? "Setting up…" : "Start my own with Google"}
      </button>
    </div>
  );
}
