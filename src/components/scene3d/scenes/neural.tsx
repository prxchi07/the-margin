"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Copies, Float, rod } from "../kit";
import type { SceneProps } from "../kit";

type Point = [number, number, number];
const LAYERS = [4, 6, 6, 3]; // neurons per layer

/*
  AI / ML: a neural network. The share of neurons lit = syllabus covered, and
  pulses run through it faster the more you focused today.
*/
export default function Neural({ c, data }: SceneProps) {
  const { nodes, edges } = useMemo(() => {
    const layers = LAYERS.map((count, l) =>
      Array.from({ length: count }, (_, i): Point => [(l - 1.5) * 1.15, (i - (count - 1) / 2) * 0.42, Math.sin(l * 2 + i) * 0.3]),
    );
    const links: [Point, Point][] = [];
    for (let l = 0; l < layers.length - 1; l++) {
      for (const from of layers[l]) for (const to of layers[l + 1]) links.push([from, to]);
    }
    return { nodes: layers.flat(), edges: links };
  }, []);
  const lit = Math.max(1, Math.round(nodes.length * data.coverage));
  const links = useMemo(() => edges.map(([from, to]) => rod(from, to, 0.008, c.border)), [edges, c.border]);
  const neurons = useMemo(() => nodes.map((position, i) => ({ position, color: i < lit ? c.field1 : c.muted })), [nodes, lit, c.field1, c.muted]);
  return (
    <Float amount={0.06} spin={0.35}>
      <Copies items={links}>
        <cylinderGeometry args={[1, 1, 1, 4]} />
      </Copies>
      <Copies items={neurons}>
        <sphereGeometry args={[0.13, 16, 12]} />
      </Copies>
      {Array.from({ length: 9 }, (_, i) => <Pulse key={i} path={edges[(i * 11) % edges.length]} offset={i / 9} speed={0.2 + data.focus * 0.9} color={i % 2 ? c.field2 : c.field3} />)}
    </Float>
  );
}

// A spark sliding from one neuron to the next, over and over
function Pulse({ path, offset, speed, color }: { path: [Point, Point]; offset: number; speed: number; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() * speed + offset) % 1; // 0 at the start of the link, 1 at the end
    ref.current?.position.set(...(path[0].map((from, axis) => from + (path[1][axis] - from) * t) as Point));
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.055, 8, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
    </mesh>
  );
}
