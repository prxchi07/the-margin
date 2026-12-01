"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { useNotes, useProfile, useReadings, useSubjects } from "@/hooks/useStudyData";
import { useAiStatus } from "@/hooks/useAiStatus";
import { useToday } from "@/hooks/useToday";
import { callAi } from "@/lib/aiClient";
import type { ChatMessage, ChatSource } from "@/lib/aiChat";
import { buildStudyDocs } from "@/lib/studyContext";
import { cardClasses, inputClasses, primaryButton, secondaryButton } from "@/components/ui/styles";

// One turn in the chat. Assistant turns also carry the sources they used.
type Turn = ChatMessage & { sources?: ChatSource[] };

// One-click prompts (the plan's "explain simply, quiz me, revision plan")
const quickActions = [
  { label: "Explain simply", prompt: "Explain this simply, with an everyday example: " },
  { label: "Quiz me", prompt: "Quiz me with 5 short questions (answers at the end) on: " },
  { label: "Revision plan", prompt: "Make me a day-by-day revision plan for my upcoming exams, based on my syllabus progress and exam dates." },
  { label: "What's left?", prompt: "Which syllabus topics have I not done yet, subject by subject?" },
];

/*
  The assistant answers from YOUR syllabus, notes and reading list (sent with
  each question; the server picks the relevant parts) and shows its sources.
  The conversation isn't saved: it clears when you leave the page.
*/
export default function AssistantView() {
  const { user } = useAuth();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const { notes } = useNotes();
  const { readings } = useReadings();
  const { profile } = useProfile();
  const today = useToday();
  const { status, refresh } = useAiStatus();

  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [provider, setProvider] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null); // a "ref" points at a real DOM element, here the end of the chat

  // Scroll to the newest message whenever the chat grows
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns, thinking]);

  if (today === null || subjectsLoading) return <p className="text-sm text-text-muted">Loading…</p>;

  if (status !== null && status.providers.length === 0) {
    return (
      <p className={`${cardClasses} text-sm text-text-muted`}>
        The AI assistant isn&apos;t set up on this server yet. Add <code>GEMINI_API_KEY</code> (or <code>OPENROUTER_API_KEY</code>) to <code>.env.local</code> and restart.
      </p>
    );
  }

  async function ask(question: string) {
    if (!user || question.trim() === "" || thinking || today === null) return;
    const conversation: Turn[] = [...turns, { role: "user", text: question.trim() }];
    setTurns(conversation);
    setInput("");
    setError("");
    setThinking(true);
    try {
      const result = await callAi<{ answer: string; sources: ChatSource[] }>(user, "/api/ai/chat", {
        // Only role + text go to the server (not the sources of earlier answers)
        messages: conversation.map((turn) => ({ role: turn.role, text: turn.text })),
        docs: buildStudyDocs(subjects, notes, readings, today),
        field: profile.field,
        provider: provider || undefined,
      });
      setTurns([...conversation, { role: "assistant", text: result.answer, sources: result.sources }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setTurns(turns); // take the unanswered question back out…
      setInput(question); // …and put it back in the box to retry
    } finally {
      setThinking(false);
      refresh(); // update "requests left today"
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(input);
  }

  function runQuickAction(prompt: string) {
    // Prompts ending in ": " need a topic: put them in the box. The others are sent straight away.
    if (prompt.endsWith(": ")) setInput(prompt);
    else void ask(prompt);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
        {status && status.providers.length > 1 && (
          <select value={provider} onChange={(e) => setProvider(e.target.value)} aria-label="AI provider" className="rounded-control border border-border bg-surface px-2 py-1">
            {status.providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        )}
        {status && status.providers.length === 1 && <span>Using {status.providers[0].label}</span>}
        {status && <span>· {status.remaining} AI requests left today</span>}
        {turns.length > 0 && (
          <button type="button" onClick={() => setTurns([])} className="ml-auto hover:text-text">
            New chat
          </button>
        )}
      </div>

      {turns.length === 0 && (
        <div className={cardClasses}>
          <p className="text-sm">Ask about anything you&apos;re studying. Answers use your syllabus, notes and reading list, and show their sources.</p>
          {subjects.length === 0 && notes.length === 0 && (
            <p className="mt-2 text-xs text-text-muted">
              Tip: add <Link href="/subjects" className="text-accent">subjects with a syllabus</Link> or some <Link href="/notes" className="text-accent">notes</Link> so answers can use them.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {quickActions.map((action) => (
              <button key={action.label} type="button" onClick={() => runQuickAction(action.prompt)} className={`${secondaryButton} py-1.5`}>
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <ol className="flex flex-col gap-3" aria-live="polite">
        {turns.map((turn, index) => (
          <li key={index} className={turn.role === "user" ? "ml-auto max-w-[85%] rounded-card bg-accent-soft px-4 py-2 text-sm" : `${cardClasses} text-sm`}>
            {/* whitespace-pre-wrap keeps the AI's line breaks and "- " bullets */}
            <p className="whitespace-pre-wrap">{turn.text}</p>
            {turn.sources && turn.sources.length > 0 && (
              <details className="mt-3 text-xs text-text-muted">
                <summary className="cursor-pointer">Sources ({turn.sources.length})</summary>
                <ul className="mt-1">
                  {turn.sources.map((source) => (
                    <li key={source.n}>
                      [{source.n}] {source.title}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
        {thinking && <li className="text-sm text-text-muted">Thinking…</li>}
      </ol>
      <div ref={endRef} />

      {error && <p className="text-sm text-danger">{error}</p>}

      <form onSubmit={handleSubmit} className="sticky bottom-16 flex gap-2 md:bottom-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends, Shift+Enter makes a new line (like most chat apps)
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void ask(input);
            }
          }}
          placeholder="Ask a question…"
          aria-label="Your question"
          rows={2}
          className={`${inputClasses} resize-none shadow-sm`}
        />
        <button type="submit" disabled={thinking || input.trim() === ""} className={primaryButton}>
          Ask
        </button>
      </form>
      <p className="text-xs text-text-muted">AI can be wrong. Check important facts against your textbook or faculty.</p>
    </div>
  );
}
