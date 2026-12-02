"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Copies, Float, Grow, Stick } from "../kit";
import type { SceneProps } from "../kit";

/*
  Life sciences: one plant per subject that grows with its syllabus progress
  and flowers when it is nearly done (a wilting colour = attendance too low).
  The sun brightens with today's focus.
*/
export default function Garden({ c, data }: SceneProps) {
  const subjects = data.subjects.slice(0, 7);
  return (
    <group position={[0, -1.1, 0]} rotation={[0.08, -0.15, 0]}>
      <mesh position={[0, -0.12, 0]}>
        <boxGeometry args={[4.6, 0.3, 1.2]} />
        <meshStandardMaterial color={c.field2} roughness={1} />
      </mesh>
      {subjects.map((subject, i) => (
        <Grow key={subject.id} delay={i * 0.15} position={[(i - (subjects.length - 1) / 2) * 0.62, 0, (i % 2) * 0.25 - 0.1]}>
          <Plant coverage={subject.coverage} leaf={subject.level === "low" ? c.danger : c.field1} c={c} seed={i} />
        </Grow>
      ))}
      <Float position={[1.75, 2.2, -0.8]} seed={1} amount={0.05}>
        <mesh>
          <sphereGeometry args={[0.36, 28, 28]} />
          <meshStandardMaterial color={c.sticky} emissive={c.sticky} emissiveIntensity={0.3 + data.focus * 0.7} />
        </mesh>
        <pointLight color={c.sticky} intensity={1 + data.focus * 4} distance={5} />
      </Float>
    </group>
  );
}

function Plant({ coverage, leaf, c, seed }: { coverage: number; leaf: string; c: SceneProps["c"]; seed: number }) {
  const height = 0.25 + coverage * 1.35;
  const pairs = 1 + Math.round(coverage * 4); // pairs of leaves up the stem
  const leaves = useMemo(
    () =>
      Array.from({ length: pairs * 2 }, (_, i) => {
        const side = i % 2 ? 1 : -1; // right, left, right, left…
        return {
          position: [side * 0.13, ((Math.floor(i / 2) + 0.8) / (pairs + 0.6)) * height, 0] as [number, number, number],
          scale: [1, 0.35, 0.55] as [number, number, number],
          rotation: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, side * 0.6)),
          color: leaf,
        };
      }),
    [pairs, height, leaf],
  );
  return (
    <group rotation={[0, seed, 0]}>
      <Stick from={[0, 0, 0]} to={[0, height, 0]} radius={0.028} color={c.field1} />
      <Copies items={leaves}>
        <sphereGeometry args={[0.14, 12, 10]} />
      </Copies>
      {coverage >= 0.8 && (
        <group position={[0, height, 0]}>
          {[0, 1, 2, 3, 4].map((p) => (
            <mesh key={p} position={[Math.cos(p * 1.257) * 0.12, 0.03, Math.sin(p * 1.257) * 0.12]}>
              <sphereGeometry args={[0.09, 12, 12]} />
              <meshStandardMaterial color={c.field3} />
            </mesh>
          ))}
          <mesh position={[0, 0.06, 0]}>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshStandardMaterial color={c.sticky} />
          </mesh>
        </group>
      )}
    </group>
  );
}
