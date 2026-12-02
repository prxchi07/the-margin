"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { SceneId } from "@/config/fieldSkins";
import type { SceneData } from "@/lib/sceneData";
import { Celebration, type SceneColors } from "./kit";
import Datacenter from "./scenes/datacenter";
import Clinic from "./scenes/clinic";
import Courtroom from "./scenes/courtroom";
import Market from "./scenes/market";
import Boardroom from "./scenes/boardroom";
import Laboratory from "./scenes/laboratory";
import Studio from "./scenes/studio";
import Desk from "./scenes/desk";
import Neural from "./scenes/neural";
import Chip from "./scenes/chip";
import Gears from "./scenes/gears";
import Skyline from "./scenes/skyline";
import Cosmos from "./scenes/cosmos";
import Garden from "./scenes/garden";

/*
  The WebGL canvas for a field's 3D scene. This file (and three.js with it)
  is only downloaded on the front page, after the rest of the page has
  loaded — see FieldHero.
*/

const scenes: Record<SceneId, (props: { c: SceneColors; data: SceneData }) => React.ReactNode> = {
  datacenter: Datacenter,
  clinic: Clinic,
  courtroom: Courtroom,
  market: Market,
  boardroom: Boardroom,
  laboratory: Laboratory,
  studio: Studio,
  desk: Desk,
  neural: Neural,
  chip: Chip,
  gears: Gears,
  skyline: Skyline,
  cosmos: Cosmos,
  garden: Garden,
};

const TOKENS = ["--field-1", "--field-2", "--field-3", "--accent", "--text", "--surface", "--surface-muted", "--border", "--screen-bg", "--danger", "--sticky"];

/*
  Read the colour tokens from the page, and read them again whenever the theme
  or field changes (a MutationObserver watches the <html> tag's attributes).
  useSyncExternalStore = "subscribe to something outside React".
*/
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-palette"] });
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener("change", onChange);
  };
}
function readTokens(): string {
  const style = getComputedStyle(document.documentElement);
  return TOKENS.map((name) => style.getPropertyValue(name).trim()).join("|");
}

function useSceneColors(): SceneColors {
  const raw = useSyncExternalStore(subscribe, readTokens, () => "");
  return useMemo(() => {
    const [field1, field2, field3, accent, text, surface, muted, border, screen, danger, sticky] = raw.split("|").map((v) => v || "#888888");
    return { field1, field2, field3, accent, text, surface, muted, border, screen, danger, sticky };
  }, [raw]);
}

// The camera drifts towards the mouse a little, so the scene feels 3D when you move
function Rig() {
  useFrame(({ camera, pointer }) => {
    camera.position.x += (pointer.x * 0.7 - camera.position.x) * 0.08;
    camera.position.y += (0.25 + pointer.y * 0.4 - camera.position.y) * 0.08;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

const FRAMES_PER_SECOND = 30; // plenty for slow motion, and half the work of 60

// Asks for a new frame 30 times a second (the canvas itself only draws when asked)
function Ticker() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 1000 / FRAMES_PER_SECOND);
    return () => window.clearInterval(id);
  }, [invalidate]);
  return null;
}

// Reports once, when the first frame is being drawn (so the page can fade the scene in)
function FirstFrame({ onDrawn }: { onDrawn: () => void }) {
  const reported = useRef(false);
  useFrame(() => {
    if (reported.current) return;
    reported.current = true;
    onDrawn();
  });
  return null;
}

type FieldSceneProps = { scene: SceneId; data: SceneData; animate: boolean; onDrawn: () => void };

export default function FieldScene({ scene, data, animate, onDrawn }: FieldSceneProps) {
  const colors = useSceneColors();
  const Scene = scenes[scene];
  return (
    <Canvas
      // "demand" = draw only when asked: by Ticker while animating, otherwise just once (off-screen / reduce motion)
      frameloop="demand"
      dpr={[1, 1.5]} // cap the resolution so phones don't overheat
      camera={{ position: [0, 0.25, 5.4], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 4, 5]} intensity={1.4} />
      <pointLight position={[-3, 1, 2]} intensity={1.2} color={colors.field1} />
      <Scene c={colors} data={data} />
      {animate && <Ticker />}
      {animate && <Celebration c={colors} />}
      {animate && <Rig />}
      <FirstFrame onDrawn={onDrawn} />
    </Canvas>
  );
}
