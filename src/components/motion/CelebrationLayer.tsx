"use client";

import { useEffect, useState } from "react";
import { useLook } from "@/hooks/useLook";
import { onCelebrate } from "@/lib/celebrate";

const PIECES = 14;
const LASTS_MS = 1700; // a little longer than the CSS animation

/*
  When something is finished (a task, a focus session, a review…), your
  field's objects fly up from the bottom of the screen. Decoration only:
  it can't be clicked, screen readers skip it, and "reduce motion" hides it.
*/
export default function CelebrationLayer() {
  const { skin } = useLook();
  const [burst, setBurst] = useState(0); // 0 = nothing showing; a new number = a new burst

  useEffect(() => onCelebrate(() => setBurst((n) => n + 1)), []);
  useEffect(() => {
    if (burst === 0) return;
    const id = window.setTimeout(() => setBurst(0), LASTS_MS);
    return () => window.clearTimeout(id); // another burst started, or the page closed
  }, [burst]);

  if (burst === 0) return null;
  return (
    <div key={burst} className="celebration" aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => {
        const Icon = skin.motifs[i % skin.motifs.length];
        const style = {
          left: `${6 + (i / PIECES) * 90}%`,
          color: `var(--field-${(i % 3) + 1})`,
          "--rise": `${35 + ((i * 37) % 40)}vh`, // a different height for each piece
          "--turn": `${(i % 2 ? 1 : -1) * (120 + i * 25)}deg`,
          animationDelay: `${(i % 5) * 60}ms`,
        } as React.CSSProperties;
        return <Icon key={i} size={22 + (i % 3) * 8} strokeWidth={1.75} style={style} />;
      })}
    </div>
  );
}
