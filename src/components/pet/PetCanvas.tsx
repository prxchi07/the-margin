"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { coatFor, speciesFor } from "@/config/pets";
import { petStage, type Pet, type PetAction } from "@/lib/pet";
import { Ticker, useSceneColors } from "@/components/scene3d/canvas";
import PetModel, { LiteDetail, type Look, type PetPart } from "./PetModel";
import Den from "./Den";

type PetCanvasProps = {
  pet: Pet;
  action: PetAction;
  actionId: number;
  animate: boolean; // false = one still picture ("reduce motion")
  den?: { hour: number } | null; // its room (pet page only)
  onTouch?: (part: PetPart) => void;
};

/** The corner pet is always there, so it draws less often: rarely while still, more while it moves. */
function framesFor(action: PetAction, inRoom: boolean): number {
  const still = action === "idle" || action === "sleep" || action === "study";
  if (inRoom) return action === "sleep" ? 12 : 30;
  return still ? (action === "idle" ? 12 : 6) : 24;
}

/** The 3D canvas around the pet. Only ever loaded lazily (three.js is big). */
export default function PetCanvas({ pet, action, actionId, animate, den = null, onTouch }: PetCanvasProps) {
  const c = useSceneColors();
  const box = useRef<HTMLDivElement>(null);
  const look = useRef<Look>({ x: 0, y: 0 });
  const [visible, setVisible] = useState(true);
  const species = speciesFor(pet.species);

  // The whole page's cursor, as seen from the pet (so it watches you anywhere)
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const rect = box.current?.getBoundingClientRect();
      if (!rect) return;
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      look.current = { x: clamp((event.clientX - rect.left - rect.width / 2) / 400), y: clamp(-(event.clientY - rect.top - rect.height / 2) / 400) };
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Draw nothing while the tab is in the background or the pet is scrolled away
  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="h-full w-full" aria-hidden="true">
      <Canvas
        frameloop="demand"
        dpr={den ? [1, 1.75] : [1, 1.25]}
        camera={den ? { position: [0, 1.6, 5], fov: 38 } : { position: [0, 1.35, 5.1], fov: 32 }}
        onCreated={({ camera }) => camera.lookAt(0, den ? 1.15 : 1.1, 0)}
        gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      >
        <hemisphereLight args={["#ffffff", "#b59c86", 1.5]} />
        <directionalLight position={[2.5, 4, 4]} intensity={1.7} />
        {/* A coloured light from behind gives the fur a bright edge */}
        <pointLight position={[-2.5, 2.5, -2]} intensity={9} color={c.field1} />
        {den && <Den hour={den.hour} c={c} />}
        <LiteDetail value={den === null}>
        <PetModel species={species} coat={coatFor(species, pet.coat)} accessory={pet.accessory} action={action} actionId={actionId} size={petStage(pet.bond).size} look={look} c={c} onTouch={onTouch} />
        </LiteDetail>
        {animate && visible && <Ticker fps={framesFor(action, den !== null)} />}
      </Canvas>
    </div>
  );
}
