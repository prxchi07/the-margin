"use client";

import VoiceTextarea from "@/components/ui/VoiceTextarea";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { useChats, useNotes, usePages, useProfile, useReadings, useSubjects } from "@/hooks/useStudyData";
import { useAiStatus } from "@/hooks/useAiStatus";
import { useToday } from "@/hooks/useToday";
import { apiHeaders } from "@/lib/firebase";
import type { ChatMessage, ChatSource, SavedChat } from "@/lib/aiChat";
import { CHAT_ERROR_MARK, SAVED_TURNS_MAX } from "@/lib/aiChat";
import { streamFetch } from "@/lib/streamFetch";
import { buildStudyDocs, sourceHref } from "@/lib/studyContext";
import { Kicker } from "@/components/ui/journal";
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
  Answers STREAM in: the text appears as the AI writes it. Chats are saved.
*/
export default function AssistantView() {
  const { user } = useAuth();
  const { subjects, loading: subjectsLoading } = useSubjects();
  const { notes } = useNotes();
  const { pages } = usePages();
  const { readings } = useReadings();
  const { chats, saveChat, deleteChat } = useChats();
  const { profile } = useProfile();
  const today = useToday();
  const { status, refresh } = useAiStatus();

  const [turns, setTurns] = useState<Turn[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [provider, setProvider] = useState("");
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null); // a "ref" points at a real DOM element, here the end of the chat

  // Scroll to the newest text whenever the chat grows
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns, thinking]);

  if (today === null || subjectsLoading) return <p className="font-hand text-2xl text-text-muted">Sharpening pencils…</p>;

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
    setTurns([...conversation, { role: "assistant", text: "" }]); // an empty answer that fills in as it streams
    setInput("");
    setError("");
    setThinking(true);
    let answer = "";
    let sources: ChatSource[] = [];
    try {
      const response = await streamFetch("/api/ai/chat", {
        method: "POST",
        headers: await apiHeaders(user),
        body: JSON.stringify({
          messages: conversation.map((turn) => ({ role: turn.role, text: turn.text })), // not the sources
          docs: buildStudyDocs(subjects, notes, readings, today, pages),
          field: profile.field,
          branch: profile.branch ?? "",
          provider: provider || undefined,
        }),
      });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Something went wrong. Try again.");
      }
      // Read the stream: first line = JSON (sources), then the answer text
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let received = "";
      let headerRead = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += decoder.decode(value, { stream: true });
        if (!headerRead) {
          const newline = received.indexOf("\n");
          if (newline === -1) continue; // first line not complete yet
          sources = (JSON.parse(received.slice(0, newline)) as { sources: ChatSource[] }).sources;
          received = received.slice(newline + 1);
          headerRead = true;
        }
        answer = received;
        setTurns([...conversation, { role: "assistant", text: answer, sources }]);
      }
      const errorAt = answer.indexOf(CHAT_ERROR_MARK);
      if (errorAt !== -1) {
        const message = answer.slice(errorAt + CHAT_ERROR_MARK.length);
        answer = answer.slice(0, errorAt).trim();
        if (answer === "") throw new Error(message);
        setError(message); // part of an answer arrived before the error: keep it
      }
      const finished: Turn[] = [...conversation, { role: "assistant", text: answer.trim(), sources }];
      setTurns(finished);
      // Save the conversation (only the latest turns, so it stays small)
      const id = chatId ?? crypto.randomUUID();
      setChatId(id);
      const saved: SavedChat = { id, title: finished[0].text.slice(0, 60), turns: finished.slice(-SAVED_TURNS_MAX), updatedAt: new Date().toISOString() };
      saveChat(saved);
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

  function openChat(chat: SavedChat) {
    setTurns(chat.turns);
    setChatId(chat.id);
    setError("");
  }

  const recentChats = [...chats].sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)).slice(0, 8);

  return (
    <div className="flex flex-col gap-3" data-no-reload={thinking ? "" : undefined}>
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
          <button type="button" onClick={() => { setTurns([]); setChatId(null); setError(""); }} className="ml-auto hover:text-text">
            New chat
          </button>
        )}
      </div>

      {turns.length === 0 && (
        <>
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
          {recentChats.length > 0 && (
            <div>
              <Kicker className="mb-1 border-b border-ink pb-1">Earlier chats</Kicker>
              <ul>
                {recentChats.map((chat) => (
                  <li key={chat.id} className="flex items-center gap-3 border-b border-rule py-1.5 text-sm">
                    <button type="button" onClick={() => openChat(chat)} className="min-w-0 flex-1 truncate text-left hover:text-accent">
                      <span className="font-display text-lg">{chat.title}</span>
                    </button>
                    <span className="shrink-0 text-xs text-text-muted">{chat.updatedAt.slice(0, 10)}</span>
                    <button type="button" onClick={() => deleteChat(chat.id)} aria-label={`Delete chat "${chat.title}"`} className="text-xs text-text-muted hover:text-danger">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <ol className="flex flex-col gap-3" aria-live="polite">
        {turns.map((turn, index) => (
          <li key={index} className={turn.role === "user" ? "ml-auto max-w-[85%] rounded-card bg-accent-soft px-4 py-2 text-sm" : `${cardClasses} text-[15px] leading-relaxed`}>
            {/* whitespace-pre-wrap keeps the AI's line breaks and "- " bullets */}
            <p className="whitespace-pre-wrap">{turn.text || (thinking ? "…" : "")}</p>
            {turn.sources && turn.sources.length > 0 && (
              <div className="mt-3 border-t border-rule pt-2 text-xs text-text-muted">
                <span className="kicker mr-2">Sources</span>
                {turn.sources.map((source) => (
                  <Link key={source.n} href={sourceHref(source.docId)} className="mr-3 inline-block hover:text-accent hover:underline">
                    [{source.n}] {source.title}
                  </Link>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
      <div ref={endRef} />

      {error && <p className="text-sm text-danger">{error}</p>}

      <form onSubmit={handleSubmit} className="stick-tools sticky bottom-20 flex gap-2 md:bottom-4">
        <VoiceTextarea
          micOpens="up"
          value={input}
          onText={setInput}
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
