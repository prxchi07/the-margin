"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { speciesFor } from "@/config/pets";
import { useHydrated } from "@/hooks/useHydrated";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { usePet } from "@/hooks/usePet";
import { usePetBrain } from "@/hooks/usePetBrain";
import { useReducedMotion, hasWebGL } from "@/hooks/useMotion";
import { onCelebrate } from "@/lib/celebrate";
import type { PetAction } from "@/lib/pet";

const PetCanvas = dynamic(() => import("./PetCanvas"), { ssr: false, loading: () => null });
const noop = () => () => {};
const WIDTH = 132;

/** The pet sitting in the corner of every page. Nothing is loaded until you've adopted one. */
export default function CornerPet() {
  const { pet, loading, care } = usePet();
  const hydrated = useHydrated();
  // Finished work earns a treat on EVERY page, even where the pet isn't shown
  // Something finished before the pet has loaded is remembered and rewarded a moment later.
  const waiting = useRef(0);
  const reward = useEffectEvent(() => {
    if (loading) waiting.current += 1;
    else if (pet.adopted) care("finished");
  });
  useEffect(() => onCelebrate(() => reward()), []);
  const settle = useEffectEvent(() => {
    if (pet.adopted) for (let i = 0; i < waiting.current; i++) care("finished");
    waiting.current = 0;
  });
  useEffect(() => {
    if (!loading) settle();
  }, [loading]);

  const pathname = usePathname();
  // Everywhere except its own room (it's big there)
  if (!hydrated || loading || !pet.adopted || !pet.corner || pathname === "/pet") return null;
  return <Companion writing={pathname.startsWith("/pages/")} />;
}

// writing = the page editor's toolbar is at the bottom; on phones the pet stands above it
function Companion({ writing }: { writing: boolean }) {
  const { pet, care, updatePet } = usePet();
  const { action, actionId, act } = usePetBrain();
  const reduced = useReducedMotion();
  const webgl = useSyncExternalStore(noop, hasWebGL, () => false);
  const [ready, setReady] = useState(false); // wait until the page itself has settled
  const [saying, setSaying] = useState("");
  const [x, setX] = useLocalStorage("studyhub.petX", 0); // how far from the right edge, in pixels
  const drag = useRef<{ startX: number; from: number; moved: boolean } | null>(null);
  const [dragX, setDragX] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (saying === "") return;
    const id = window.setTimeout(() => setSaying(""), 2600);
    return () => window.clearTimeout(id);
  }, [saying]);

  if (!ready || !webgl) return null;
  const name = pet.name || "Your pet";

  function petIt() {
    const reactions: PetAction[] = ["happy", "boop", "wave", "giggle"];
    act(reactions[Math.floor(Math.random() * reactions.length)]);
    care("pet");
    setSaying(speciesFor(pet.species).sound);
  }

  return (
    <div className={`pet-corner group fixed z-[15] md:bottom-0 ${writing ? "bottom-36" : "bottom-16"}`} style={{ right: Math.max(8, dragX ?? x), width: WIDTH }}>
      {saying && <p className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-surface px-3 font-hand text-lg" role="status">{saying}</p>}
      {action === "sleep" && <span className="pet-zzz" aria-hidden="true">z</span>}
      <button
        type="button"
        aria-label={`Pet ${name}`}
        title="Click to pet, drag to move"
        className="block h-24 w-full sm:h-36 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId); // keep following the pointer outside the button
          drag.current = { startX: e.clientX, from: x, moved: false };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const by = drag.current.startX - e.clientX;
          if (Math.abs(by) > 6) drag.current.moved = true; // a tiny wobble is still a click
          if (drag.current.moved) setDragX(Math.max(8, Math.min(window.innerWidth - WIDTH - 8, drag.current.from + by)));
        }}
        onPointerUp={() => {
          if (drag.current?.moved && dragX !== null) setX(dragX);
        }}
        onClick={() => {
          const moved = drag.current?.moved;
          drag.current = null;
          setDragX(null);
          if (!moved) petIt();
        }}
      >
        <PetCanvas pet={pet} action={action} actionId={actionId} animate={!reduced} />
      </button>
      <span className="absolute right-0 top-0 flex gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <Link href="/pet" className="rounded-full border border-border bg-surface px-2 text-xs hover:text-accent">visit</Link>
        <button type="button" onClick={() => updatePet({ corner: false })} aria-label={`Send ${name} to its room`} title="Send to its room (bring it back on the Pet page)" className="grid h-5 w-5 place-items-center rounded-full border border-border bg-surface text-text-muted hover:text-text"><X size={11} /></button>
      </span>
    </div>
  );
}
