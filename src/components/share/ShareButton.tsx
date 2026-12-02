"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { useShares } from "@/hooks/useShares";
import type { DeckPayload, TimetablePayload } from "@/lib/share";
import { secondaryButton } from "@/components/ui/styles";

type ShareButtonProps = {
  type: "deck" | "timetable";
  title: string;
  makePayload: () => DeckPayload | TimetablePayload;
};

// "Share" → creates a code classmates can type on the Import page.
export default function ShareButton({ type, title, makePayload }: ShareButtonProps) {
  const { createShare } = useShares();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function share() {
    setBusy(true);
    setError("");
    try {
      setCode(await createShare(type, title, makePayload()));
    } catch (err) {
      console.error(err);
      setError("Couldn't create a share code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (code) {
    return (
      <div className="sticky-note inline-block -rotate-1 px-4 py-2">
        <p className="kicker text-sticky-text">Share code</p>
        <p className="font-display text-3xl tracking-widest">{code.slice(0, 4)} {code.slice(4)}</p>
        <p className="text-xs">Classmates open More → Import with a code. It&apos;s a copy: your later changes aren&apos;t shared.</p>
        <button type="button" onClick={() => navigator.clipboard.writeText(code)} className="mt-1 text-xs underline">
          Copy code
        </button>
      </div>
    );
  }
  return (
    <span>
      <button type="button" onClick={share} disabled={busy} className={`${secondaryButton} inline-flex items-center gap-2`}>
        <Share2 size={15} aria-hidden="true" /> {busy ? "Creating code…" : `Share ${type === "deck" ? "deck" : "timetable"}`}
      </button>
      {error && <span className="ml-2 text-sm text-danger">{error}</span>}
    </span>
  );
}
