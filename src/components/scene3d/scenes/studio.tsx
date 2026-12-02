"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Float } from "../kit";
import type { SceneProps } from "../kit";

/*
  Arts: a painter's palette (with its thumb hole) and blobs of paint, a
  brush, a picture frame and a small stack of books. Blobs of paint = tasks done today (up to 5); the picture
  in the frame is filled in as far as your syllabus.
*/
export default function Studio({ c, data }: SceneProps) {
  const palette = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absellipse(0, 0, 1, 0.72, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path();
    hole.absellipse(-0.55, -0.15, 0.13, 0.1, 0, Math.PI * 2, true, 0);
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
    g.center();
    return g;
  }, []);
  const paints = [c.field1, c.field2, c.field3, c.accent, c.danger].slice(0, data.tasksDone);
  return (
    <group>
      <Float position={[-0.6, -0.1, 0.2]} seed={0} amount={0.06} spin={0.25}>
        <group rotation={[-0.9, 0, 0.2]}>
          <mesh geometry={palette}>
            <meshStandardMaterial color={c.sticky} roughness={0.7} />
          </mesh>
          {paints.map((colour, i) => (
            <mesh key={i} position={[-0.1 + Math.cos(i * 1.1) * 0.55, Math.sin(i * 1.1) * 0.38 + 0.05, 0.08]} scale={[1, 1, 0.45]}>
              <sphereGeometry args={[0.12, 18, 18]} />
              <meshStandardMaterial color={colour} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </Float>
      <Float position={[0.8, 0.3, 0.5]} seed={1} amount={0.1} spin={0.5}>
        <group rotation={[0, 0, -0.9]}>
          <mesh>
            <cylinderGeometry args={[0.045, 0.06, 1.3, 12]} />
            <meshStandardMaterial color={c.field2} />
          </mesh>
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.06, 0.05, 0.16, 12]} />
            <meshStandardMaterial color={c.border} metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <coneGeometry args={[0.06, 0.22, 12]} />
            <meshStandardMaterial color={c.field1} />
          </mesh>
        </group>
      </Float>
      <Float position={[1.6, -0.3, -0.6]} seed={2} amount={0.05} spin={0.2}>
        {[[0, 0.55, 1.1, 0.1], [0, -0.55, 1.1, 0.1], [0.55, 0, 0.1, 1.2], [-0.55, 0, 0.1, 1.2]].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0]}>
            <boxGeometry args={[w, h, 0.08]} />
            <meshStandardMaterial color={c.field3} metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 0, -0.03]}>
          <planeGeometry args={[1, 1]} />
          <meshStandardMaterial color={c.surface} side={THREE.DoubleSide} />
        </mesh>
        {/* Painted from the bottom up */}
        <mesh position={[0, -0.5 + Math.max(0.02, data.coverage) / 2, -0.02]}>
          <planeGeometry args={[1, Math.max(0.02, data.coverage)]} />
          <meshStandardMaterial color={c.field2} side={THREE.DoubleSide} />
        </mesh>
      </Float>
      <group position={[-1.8, -1.0, 0]}>
        {[c.field1, c.field3, c.field2].map((colour, i) => (
          <mesh key={i} position={[0, i * 0.13, 0]} rotation={[0, i * 0.25, 0]}>
            <boxGeometry args={[0.8, 0.12, 0.55]} />
            <meshStandardMaterial color={colour} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
