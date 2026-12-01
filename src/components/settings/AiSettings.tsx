"use client";

import { useAiStatus } from "@/hooks/useAiStatus";
import { cardClasses } from "@/components/ui/styles";

// Which AI providers the server has keys for, and today's remaining requests.
export default function AiSettings() {
  const { status } = useAiStatus();
  return (
    <section className={`${cardClasses} p-5 text-sm`}>
      <h2 className="kicker mb-3 border-b border-ink pb-1">AI</h2>
      {status === null ? (
        <p className="text-text-muted">Checking…</p>
      ) : status.providers.length === 0 ? (
        <p className="text-text-muted">No AI provider is set up on this server. The owner adds GEMINI_API_KEY or OPENROUTER_API_KEY to the server&apos;s environment.</p>
      ) : (
        <p className="text-text-muted">
          Available: {status.providers.map((p) => p.label).join(", ")} · {status.remaining} requests left today (syllabus import, AI flashcards and the assistant share this limit).
        </p>
      )}
    </section>
  );
}
