"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Blinker, Copies, Float, rod } from "../kit";
import type { SceneProps } from "../kit";

type Point = [number, number, number];
const TRACES = 16;

// Each trace leaves the chip, then bends towards the edge of the board
const traces = Array.from({ length: TRACES }, (_, i) => {
  const side = i % 4;
  const along = (Math.floor(i / 4) - 1.5) * 0.28;
  const turn = (p: [number, number]): Point => {
    const [x, y] = [[p[0], p[1]], [-p[1], p[0]], [-p[0], -p[1]], [p[1], -p[0]]][side];
    return [x, y, 0.09];
  };
  return [turn([0.5, along]), turn([0.85, along]), turn([1.4, along * 2])];
});

/*
  Electronics: a circuit board. Lit traces = syllabus covered, the signals'
  speed = today's focus, blinking LEDs = streak days.
*/
export default function Chip({ c, data }: SceneProps) {
  const lit = Math.round(TRACES * data.coverage);
  const { wires, pads } = useMemo(() => {
    const colorOf = (i: number) => (i < lit ? c.field2 : c.muted);
    return {
      wires: traces.flatMap(([a, b, end], i) => [rod(a, b, 0.022, colorOf(i)), rod(b, end, 0.022, colorOf(i))]),
      pads: traces.map(([, , end], i) => ({ position: end, color: colorOf(i) })),
    };
  }, [lit, c.field2, c.muted]);
  return (
    <Float amount={0.06} spin={0.3}>
      <group rotation={[-0.75, 0, 0.35]}>
        <mesh>
          <boxGeometry args={[3.2, 3.2, 0.1]} />
          <meshStandardMaterial color={c.screen} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.16]}>
          <boxGeometry args={[1, 1, 0.22]} />
          <meshStandardMaterial color={c.border} metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.28]}>
          <boxGeometry args={[0.5, 0.5, 0.03]} />
          <meshStandardMaterial color={c.field1} emissive={c.field1} emissiveIntensity={0.3 + data.focus} />
        </mesh>
        <Copies items={wires}>
          <cylinderGeometry args={[1, 1, 1, 6]} />
        </Copies>
        <Copies items={pads}>
          <sphereGeometry args={[0.06, 10, 8]} />
        </Copies>
        {traces.slice(0, lit).map((points, i) => <Signal key={i} points={points} offset={i / TRACES} speed={0.3 + data.focus * 1.2} color={c.field3} />)}
        {Array.from({ length: Math.min(7, data.streak) }, (_, i) => <Blinker key={i} position={[-1.2 + i * 0.4, -1.5, 0.1]} color={c.field3} seed={i} />)}
      </group>
    </Float>
  );
}

// A bright dot travelling along both halves of a trace
function Signal({ points, offset, speed, color }: { points: Point[]; offset: number; speed: number; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = ((clock.getElapsedTime() * speed + offset) % 1) * 2; // 0–1 = first half, 1–2 = second half
    const half = Math.floor(t);
    const [from, to] = [points[half], points[half + 1]];
    ref.current?.position.set(...(from.map((v, axis) => v + (to[axis] - v) * (t - half)) as Point));
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.05, 10, 10]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} />
    </mesh>
  );
}
