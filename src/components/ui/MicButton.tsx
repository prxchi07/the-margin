"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Mic, Square } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { speechLanguages, speechSupported, startListening, stopListening, useSpeech } from "@/lib/speech";

const noop = () => () => {};

type MicButtonProps = {
  onWords: (text: string) => void; // called with each finished phrase
  opens?: "down" | "up"; // which way its little panel opens ("up" for boxes at the bottom of the screen)
  label: string; // what it types into, for screen readers
};

/** Press to talk, press again to stop. Hidden in browsers that can't do dictation. */
export default function MicButton({ onWords, label, opens = "down" }: MicButtonProps) {
  const id = useId();
  const supported = useSyncExternalStore(noop, speechSupported, () => false);
  const [lang, setLang] = useLocalStorage("studyhub.speechLang", speechLanguages[0].id);
  const [noticeSeen, setNoticeSeen] = useLocalStorage("studyhub.micNotice", false);
  const [asking, setAsking] = useState(false);
  const { owner, heard, error } = useSpeech();
  const listening = owner === id;

  // Words can arrive many renders after the button was pressed, so always call the LATEST handler
  const latest = useRef(onWords);
  useEffect(() => {
    latest.current = onWords;
  }, [onWords]);
  const isOwner = useRef(false);
  useEffect(() => {
    isOwner.current = listening;
  }, [listening]);
  // Never leave the microphone on after its box has gone
  useEffect(() => () => { if (isOwner.current) stopListening(); }, []);

  if (!supported) return null;

  const start = () => startListening(id, lang, (text) => latest.current(text));

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={() => {
          if (listening) stopListening();
          else if (noticeSeen) start();
          else setAsking(true);
        }}
        aria-label={listening ? "Stop dictation" : `Dictate: ${label}`}
        aria-pressed={listening}
        title={listening ? "Stop" : "Speak instead of typing"}
        className={`grid h-8 w-8 place-items-center rounded-full border ${listening ? "mic-live border-danger bg-danger text-on-accent" : "border-border bg-surface text-text-muted hover:text-accent"}`}
      >
        {listening ? <Square size={13} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
      </button>

      {(listening || asking || error?.owner === id) && (
        <span className={`absolute right-0 z-20 block w-64 ${opens === "up" ? "bottom-full mb-1" : "top-full mt-1"} rounded-card border border-border bg-surface p-3 text-left text-sm shadow-lg`} role="status">
          {asking ? (
            <>
              <span className="block">Your browser turns speech into text. Chrome and Edge send the sound to their own servers to do it. The Margin only gets the words, never the sound.</span>
              <span className="mt-2 flex gap-2">
                <button type="button" onClick={() => { setNoticeSeen(true); setAsking(false); start(); }} className="rounded-control bg-accent px-3 py-1 text-on-accent">
                  OK, start
                </button>
                <button type="button" onClick={() => setAsking(false)} className="px-2 py-1 text-text-muted">
                  Not now
                </button>
              </span>
            </>
          ) : listening ? (
            <>
              <span className="block font-hand text-xl leading-tight text-accent">{heard || "listening…"}</span>
              <select
                value={lang}
                aria-label="Dictation language"
                onChange={(e) => {
                  setLang(e.target.value);
                  startListening(id, e.target.value, (text) => latest.current(text)); // restart in the new language
                }}
                className="mt-2 w-full rounded-control border border-border bg-surface px-2 py-1 text-xs"
              >
                {speechLanguages.map((language) => (
                  <option key={language.id} value={language.id}>{language.label}</option>
                ))}
              </select>
            </>
          ) : (
            <span className="text-danger">{error?.text}</span>
          )}
        </span>
      )}
    </span>
  );
}
