"use client";

import { usePathname } from "next/navigation";
import { useLook } from "@/hooks/useLook";

/*
  The field's objects at the right of every page header: a little fan of paper
  tiles standing up in 3D (CSS only, no three.js). Which object stands at the
  front depends on the page, so pages don't all look the same.
*/
export default function FieldMark() {
  const pathname = usePathname();
  const { skin } = useLook();
  // A stable number from the page's address (the same page always gets the same object)
  const start = [...pathname].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % skin.motifs.length;
  const tiles = [0, 1, 2].map((i) => skin.motifs[(start + i) % skin.motifs.length]);
  return (
    <div className="field-mark hidden sm:flex" aria-hidden="true">
      {tiles.map((Icon, i) => (
        <span key={i} className="field-mark-tile" style={{ "--n": i, color: `var(--field-${i + 1})` } as React.CSSProperties}>
          <Icon size={26} strokeWidth={1.5} />
        </span>
      ))}
    </div>
  );
}
