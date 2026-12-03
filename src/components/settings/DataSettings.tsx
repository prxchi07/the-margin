"use client";

import { useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { apiHeaders, getDb } from "@/lib/firebase";
import { useAuth } from "@/components/auth/AuthProvider";
import { USER_COLLECTIONS } from "@/lib/userData";
import { cardClasses, inputClasses, secondaryButton } from "@/components/ui/styles";

/*
  Your data, your call:
  - Download: every collection under your account, as one JSON file.
  - Delete: the server deletes all your data, tokens and shares, then the
    sign-in account itself. You type DELETE first, because it can't be undone.
*/
export default function DataSettings() {
  const { user, signOutUser } = useAuth();
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function download() {
    if (!user) return;
    setBusy(true);
    try {
      const data: Record<string, unknown[]> = {};
      for (const name of USER_COLLECTIONS) {
        const snapshot = await getDocs(collection(getDb(), "users", user.uid, name));
        data[name] = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      // Make a file in the browser and "click" a hidden link to download it
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), app: "The Margin", data }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `the-margin-export-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Download started.");
    } catch (error) {
      console.error(error);
      setMessage("Couldn't export. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    if (!user || confirmText !== "DELETE") return;
    setBusy(true);
    try {
      const response = await fetch("/api/account", { method: "DELETE", headers: await apiHeaders(user, false) });
      if (!response.ok) throw new Error(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Delete failed.");
      // Also clear this device's own copies (the running timer, old browser data)
      Object.keys(localStorage).filter((key) => key.startsWith("studyhub.")).forEach((key) => localStorage.removeItem(key));
      await signOutUser();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Delete failed.");
      setBusy(false);
    }
  }

  return (
    <section className={`${cardClasses} p-5 text-sm`}>
      <h2 className="kicker mb-3 border-b border-ink pb-1">Your data</h2>
      <p className="mb-3 text-text-muted">What we store and who sees it: <a href="/privacy.html" className="text-accent underline">privacy page</a>.</p>
      <button type="button" onClick={download} disabled={busy} className={secondaryButton}>
        Download my data (JSON)
      </button>
      {message && <p className="mt-2 text-text-muted">{message}</p>}

      <div className="mt-5 border-t border-danger pt-3">
        <p className="font-medium text-danger">Delete my account</p>
        <p className="mt-1 text-text-muted">Deletes everything: subjects, attendance, tasks, notes, cards, shares and connector tokens, and your sign-in. This can&apos;t be undone. Download your data first if you want a copy.</p>
        <div className="mt-2 flex gap-2">
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="Type DELETE" aria-label="Type DELETE to confirm" className={`${inputClasses} max-w-40`} />
          <button type="button" onClick={deleteAccount} disabled={busy || confirmText !== "DELETE"} className="rounded-control bg-danger px-4 py-2 text-sm font-medium text-on-accent disabled:opacity-40">
            {busy ? "Deleting…" : "Delete forever"}
          </button>
        </div>
      </div>
    </section>
  );
}
