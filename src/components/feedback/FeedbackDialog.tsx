"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { apiHeaders } from "@/lib/firebase";
import { FEEDBACK_MAX, feedbackKinds, type FeedbackKind } from "@/lib/feedback";
import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { chipClasses, inputClasses, primaryButton } from "@/components/ui/styles";

// Any button can open it (the same small store idea as celebrate.ts)
let isOpen = false;
const listeners = new Set<() => void>();
function setOpen(next: boolean) {
  isOpen = next;
  listeners.forEach((listener) => listener());
}
export function openFeedback() {
  setOpen(true);
}

export default function FeedbackDialog() {
  const open = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => isOpen, () => false);
  return open ? <Dialog /> : null;
}

function Dialog() {
  const { user } = useAuth();
  const box = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<FeedbackKind>("broken");
  const [text, setText] = useState("");
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing");
  const [error, setError] = useState("");

  // showModal (a browser built-in) keeps the keyboard inside the dialog and closes it with Esc
  useEffect(() => {
    box.current?.showModal();
  }, []);

  async function send() {
    if (!user) return;
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: await apiHeaders(user),
        // Only the kind of page, never ids or anything you've written elsewhere
        body: JSON.stringify({ kind, text, page: `/${window.location.pathname.split("/")[1] ?? ""}`, device: navigator.userAgent, build: process.env.NEXT_PUBLIC_BUILD_ID ?? "" }),
      });
      if (!response.ok) throw new Error(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't send it. Try again.");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send it. Try again.");
      setState("writing");
    }
  }

  return (
    <dialog ref={box} onClose={() => setOpen(false)} aria-labelledby="feedback-title" className="m-auto w-[min(28rem,92vw)] rounded-card border border-ink bg-surface p-5 text-text shadow-xl backdrop:bg-black/50" data-no-reload>
      <div className="mb-3 flex items-center border-b border-ink pb-1">
        <h2 id="feedback-title" className="flex-1 font-display text-2xl">Send feedback</h2>
        <button type="button" onClick={() => box.current?.close()} aria-label="Close feedback"><X size={17} aria-hidden="true" /></button>
      </div>
      {state === "sent" ? (
        <p className="font-hand text-2xl text-success" role="status">thank you, that really helps ✓</p>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="What is it about">
            {(Object.keys(feedbackKinds) as FeedbackKind[]).map((id) => (
              <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} className={chipClasses(kind === id)}>{feedbackKinds[id]}</button>
            ))}
          </div>
          <VoiceTextarea value={text} onText={setText} rows={5} maxLength={FEEDBACK_MAX} placeholder={kind === "broken" ? "What did you do, and what happened?" : "Tell us in your own words"} aria-label="Your feedback" className={inputClasses} />
          <p className="mt-1 text-xs text-text-muted">Sent with the name of the page, your browser type and your account id, so it can be fixed.</p>
          {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
          <button type="button" onClick={send} disabled={state === "sending" || text.trim() === ""} className={`${primaryButton} mt-3`}>{state === "sending" ? "Sending…" : "Send"}</button>
        </>
      )}
    </dialog>
  );
}
