"use client";

import { useMemo } from "react";
import { Copies, type SceneColors } from "@/components/scene3d/kit";
import { isNight } from "@/lib/pet";

/** The pet's room: a rug, a shelf of books and a window showing day or night where you are. */
export default function Den({ hour, c }: { hour: number; c: SceneColors }) {
  const dark = isNight(hour) || hour >= 19 || hour < 7;
  const books = useMemo(
    () => Array.from({ length: 11 }, (_, i) => ({ position: [-2.55 + i * 0.13, 2.38 + (i % 3) * 0.03, -1.75] as [number, number, number], scale: [0.1, 0.42 + (i % 3) * 0.06, 0.3] as [number, number, number], color: [c.field1, c.field2, c.field3, c.accent][i % 4] })),
    [c.field1, c.field2, c.field3, c.accent],
  );
  const stars = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({ position: [1.35 + ((i * 37) % 100) / 100 * 1.3, 1.85 + ((i * 61) % 100) / 100 * 1.15, -1.97] as [number, number, number], color: c.sticky })),
    [c.sticky],
  );
  return (
    <group>
      {/* Floor and rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><circleGeometry args={[4.2, 48]} /><meshLambertMaterial color={c.muted} /></mesh>
      {[1.75, 1.45, 1.1].map((radius, i) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005 + i * 0.002, 0.15]}><circleGeometry args={[radius, 48]} /><meshLambertMaterial color={[c.field1, c.surface, c.field3][i]} /></mesh>
      ))}
      {/* Window */}
      <group>
        <mesh position={[2, 2.4, -2]}><boxGeometry args={[1.6, 1.5, 0.04]} /><meshBasicMaterial color={dark ? "#1c2747" : "#a9d7f2"} /></mesh>
        {dark ? <Copies items={stars}><sphereGeometry args={[0.02, 6, 6]} /></Copies> : null}
        <mesh position={[2.35, 2.7, -1.95]}><circleGeometry args={[0.2, 28]} /><meshBasicMaterial color={dark ? "#f4efd2" : "#ffd25e"} /></mesh>
        {[[2, 3.18, 1.75, 0.1], [2, 1.62, 1.75, 0.1], [1.17, 2.4, 0.1, 1.65], [2.83, 2.4, 0.1, 1.65], [2, 2.4, 0.05, 1.5], [2, 2.4, 1.6, 0.05]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, -1.93]}><boxGeometry args={[w, h, 0.1]} /><meshLambertMaterial color={c.surface} /></mesh>
        ))}
      </group>
      {/* Shelf and plant */}
      <mesh position={[-1.95, 2.1, -1.75]}><boxGeometry args={[1.7, 0.08, 0.4]} /><meshLambertMaterial color="#a8794a" /></mesh>
      <Copies items={books}><boxGeometry args={[1, 1, 1]} /></Copies>
      <group position={[2.35, 0, -0.9]}>
        <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.28, 0.2, 0.45, 20]} /><meshLambertMaterial color={c.field2} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.26) * 0.2, 0.75 + (i % 2) * 0.12, Math.sin(i * 1.26) * 0.2]} rotation={[Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5]} scale={[0.1, 0.4, 0.04]}><sphereGeometry args={[1, 14, 14]} /><meshLambertMaterial color="#4f9a57" /></mesh>
        ))}
      </group>
    </group>
  );
}
