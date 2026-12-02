"use client";

import { useLook } from "@/hooks/useLook";

type EmptyStateProps = {
  children: React.ReactNode; // what to do next (text, or text with a link)
  first?: boolean; // true = nothing has EVER been added: also show the field's own line
};

/** An empty list, in your field's style: its objects circling, its words, and what to do next. */
export default function EmptyState({ children, first = true }: EmptyStateProps) {
  const { skin } = useLook();
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
      <div className="orbit" aria-hidden="true">
        {skin.motifs.slice(0, 5).map((Icon, i) => (
          <span key={i} style={{ "--angle": `${i * 72}deg`, color: `var(--field-${(i % 3) + 1})` } as React.CSSProperties}>
            <Icon size={24} strokeWidth={1.5} />
          </span>
        ))}
      </div>
      {first && <p className="font-display text-2xl" style={{ color: "var(--field-ink-1)" }}>{skin.words.blank}</p>}
      <div className="text-sm text-text-muted">{children}</div>
    </div>
  );
}
