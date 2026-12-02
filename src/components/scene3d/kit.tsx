"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/*
  Small building blocks shared by the 3D scenes.
  (In React Three Fiber, <mesh>, <boxGeometry>… are three.js objects written
  as JSX; useFrame runs a function on every animation frame, ~60 times a second.)
*/

/** The colours a scene uses, read from the page's CSS tokens (so scenes follow the theme and field). */
export type SceneColors = {
  field1: string;
  field2: string;
  field3: string;
  accent: string;
  text: string;
  surface: string;
  muted: string;
  border: string;
  screen: string;
  danger: string;
  sticky: string;
};

/** Data a scene can react to (each scene uses what it needs). */
export type SceneData = {
  balance: number; // -1 (attendance in trouble) … 1 (comfortably safe)
  bars: number[]; // the last 7 days of focus minutes
  streak: number;
};

export type SceneProps = { c: SceneColors; data: SceneData };

/** Gently bobs and turns its children, each at its own pace (`seed`). */
export function Float({ children, seed = 0, amount = 0.12, spin = 0.2, position = [0, 0, 0] as [number, number, number] }: {
  children: React.ReactNode;
  seed?: number;
  amount?: number;
  spin?: number;
  position?: [number, number, number];
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() + seed;
    ref.current.position.y = position[1] + Math.sin(t * 1.1) * amount;
    ref.current.rotation.y = Math.sin(t * 0.4) * spin;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

/** A thin rod from point A to point B (for graph edges, chains, molecule bonds). */
export function Stick({ from, to, radius = 0.03, color }: { from: [number, number, number]; to: [number, number, number]; radius?: number; color: string }) {
  // Work out the rod's middle, length and direction once (useMemo = cache until inputs change)
  const { mid, length, quaternion } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid: a.add(b).multiplyScalar(0.5), length: dir.length(), quaternion: q };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 8]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

/** A small glowing light that blinks (server LEDs, monitors). */
export function Blinker({ position, color, speed = 2, seed = 0 }: { position: [number, number, number]; color: string; speed?: number; seed?: number }) {
  const material = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (material.current) material.current.emissiveIntensity = Math.sin(clock.getElapsedTime() * speed + seed * 2.3) > 0 ? 2.2 : 0.15;
  });
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.04, 12, 12]} />
      <meshStandardMaterial ref={material} color={color} emissive={color} emissiveIntensity={1} />
    </mesh>
  );
}

/** Turns its children slowly around the vertical axis. */
export function Spin({ children, speed = 0.3, position = [0, 0, 0] as [number, number, number] }: { children: React.ReactNode; speed?: number; position?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * speed;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}
