"use client";

import { useSyncExternalStore } from "react";

/*
  Dictation with the browser's own speech recognition (free, no key).
  Only ONE microphone can be on at a time, so this is a single small store
  shared by every mic button in the app.

  Privacy: in Chrome and Edge the sound is sent to the browser maker's
  servers to be turned into words; Safari may use Apple's. We never receive
  or store the sound, only the words.
*/

// TypeScript doesn't ship types for this API yet, so we describe the parts we use
type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type SpeechEvent = { resultIndex: number; results: { length: number; [index: number]: SpeechResult } };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export const speechLanguages = [
  { id: "en-IN", label: "English (India)" },
  { id: "en-US", label: "English (US)" },
  { id: "hi-IN", label: "हिन्दी" },
];

type State = { owner: string | null; heard: string; error: { owner: string; text: string } | null };
let state: State = { owner: null, heard: "", error: null };
let recognition: Recognition | null = null;
const listeners = new Set<() => void>();

function setState(changes: Partial<State>) {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
}
const SERVER_STATE: State = { owner: null, heard: "", error: null };

export function useSpeech(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    () => SERVER_STATE,
  );
}

export function isListening(): boolean {
  return state.owner !== null;
}

export function speechSupported(): boolean {
  const w = window as unknown as SpeechWindow;
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
}

const errorTexts: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in the browser's site settings.",
  "service-not-allowed": "Dictation is turned off in this browser or on this device.",
  "audio-capture": "No microphone found.",
  network: "Dictation needs an internet connection.",
  "language-not-supported": "This language isn't available here.",
};

export function startListening(owner: string, lang: string, onWords: (text: string) => void) {
  stopListening();
  const w = window as unknown as SpeechWindow;
  const Maker = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Maker) return;
  const current = new Maker();
  recognition = current;
  current.lang = lang;
  current.continuous = true; // keep listening through pauses
  current.interimResults = true; // show words before they're final

  current.onresult = (event) => {
    let heard = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;
      if (event.results[i].isFinal) onWords(text.trim());
      else heard += text;
    }
    if (recognition === current) setState({ heard });
  };
  current.onerror = (event) => {
    // Silence and our own stop() aren't problems
    if (event.error === "no-speech" || event.error === "aborted") return;
    if (recognition === current) recognition = null; // stops onend from starting again
    setState({ owner: null, heard: "", error: { owner, text: errorTexts[event.error] ?? "Dictation stopped. Try again." } });
  };
  current.onend = () => {
    // Browsers stop after a silence; carry on until the person presses stop
    if (recognition !== current) return;
    try {
      current.start();
    } catch {
      recognition = null;
      setState({ owner: null, heard: "" });
    }
  };
  setState({ owner, heard: "", error: null });
  try {
    current.start();
  } catch {
    recognition = null;
    setState({ owner: null, error: { owner, text: "Dictation couldn't start. Try again." } });
  }
}

export function stopListening() {
  const current = recognition;
  recognition = null; // first, so onend knows this was on purpose
  current?.stop(); // stop (not abort): the last words still arrive
  if (state.owner !== null) setState({ owner: null, heard: "" });
}

/** Add spoken words to existing text with a space, and a capital at the start of a sentence. */
export function joinSpoken(before: string, spoken: string): string {
  const words = spoken.trim();
  if (words === "") return before;
  const startsSentence = before.trim() === "" || /[.!?।]\s*$/.test(before) || before.endsWith("\n");
  const cased = startsSentence ? words[0].toUpperCase() + words.slice(1) : words;
  return before === "" || /\s$/.test(before) ? before + cased : `${before} ${cased}`;
}
