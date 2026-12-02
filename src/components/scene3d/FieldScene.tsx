"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { SceneId } from "@/config/fieldSkins";
import type { SceneData } from "@/lib/sceneData";
import { Celebration, type SceneColors } from "./kit";
import { Ticker, useSceneColors } from "./canvas";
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

// The camera drifts towards the mouse a little, so the scene feels 3D when you move
function Rig() {
  useFrame(({ camera, pointer }) => {
    camera.position.x += (pointer.x * 0.7 - camera.position.x) * 0.08;
    camera.position.y += (0.25 + pointer.y * 0.4 - camera.position.y) * 0.08;
    camera.lookAt(0, 0, 0);
  });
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
