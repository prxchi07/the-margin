"use client";

import { useShares } from "@/hooks/useShares";
import { cardClasses } from "@/components/ui/styles";

// Your shared decks and timetables, with a way to stop sharing each one.
export default function ShareSettings() {
  const { mine, deleteShare } = useShares();
  return (
    <section className={`${cardClasses} p-5 text-sm`}>
      <h2 className="kicker mb-3 border-b border-ink pb-1">Your shared items</h2>
      {mine === null ? (
        <p className="text-text-muted">Loading…</p>
      ) : mine.length === 0 ? (
        <p className="text-text-muted">Nothing shared. Share a deck from its page, or your timetable from Attendance.</p>
      ) : (
        <ul>
          {mine.map((share) => (
            <li key={share.code} className="flex items-center justify-between gap-3 border-b border-rule py-2 last:border-b-0">
              <span>
                <span className="font-display text-lg">{share.title}</span>{" "}
                <span className="text-xs text-text-muted">
                  · {share.type} · code {share.code.slice(0, 4)} {share.code.slice(4)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Stop sharing "${share.title}"? The code stops working; copies people already made stay theirs.`)) void deleteShare(share.code);
                }}
                className="text-xs text-text-muted hover:text-danger"
              >
                Stop sharing
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
