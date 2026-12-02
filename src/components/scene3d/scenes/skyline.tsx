"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Copies, Float, Grow } from "../kit";
import type { SceneProps } from "../kit";

/*
  Civil / corporate: one building per subject, as tall as its syllabus
  progress. Lit windows = attendance is safe; red ones = below the minimum.
*/
export default function Skyline({ c, data }: SceneProps) {
  const subjects = data.subjects.slice(0, 8);
  const spacing = 0.62;
  return (
    <group rotation={[0.12, -0.35, 0]} position={[0, -1.15, 0]}>
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[5.4, 0.08, 1.8]} />
        <meshStandardMaterial color={c.muted} />
      </mesh>
      {subjects.map((subject, i) => {
        const floors = 2 + Math.round(subject.coverage * 8);
        const color = [c.field1, c.field2, c.field3][i % 3];
        const windows = subject.level === "low" ? c.danger : subject.level === "none" ? c.border : c.sticky;
        return (
          <Grow key={subject.id} delay={i * 0.12} position={[(i - (subjects.length - 1) / 2) * spacing, 0, (i % 2) * -0.35]}>
            <mesh position={[0, floors * 0.13, 0]}>
              <boxGeometry args={[0.46, floors * 0.26, 0.46]} />
              <meshStandardMaterial color={color} roughness={0.6} />
            </mesh>
            <Windows floors={floors} color={windows} />
          </Grow>
        );
      })}
      <Crane c={c} />
      <Float position={[-1.6, 2.5, -1]} seed={1} amount={0.06} spin={0.1}>
        {[[-0.3, 0, 0.22], [0, 0.08, 0.3], [0.32, 0, 0.22]].map(([x, y, r]) => (
          <mesh key={x} position={[x, y, 0]}>
            <sphereGeometry args={[r, 16, 16]} />
            <meshStandardMaterial color={c.surface} transparent opacity={0.75} />
          </mesh>
        ))}
      </Float>
    </group>
  );
}

// Two windows on every floor
function Windows({ floors, color }: { floors: number; color: string }) {
  const items = useMemo(
    () => Array.from({ length: floors * 2 }, (_, w) => ({ position: [w % 2 ? 0.11 : -0.11, 0.13 + Math.floor(w / 2) * 0.26, 0.235] as [number, number, number], color })),
    [floors, color],
  );
  return (
    <Copies items={items}>
      <boxGeometry args={[0.1, 0.11, 0.01]} />
    </Copies>
  );
}

// A tower crane slowly swinging its arm
function Crane({ c }: { c: SceneProps["c"] }) {
  const arm = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (arm.current) arm.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.3) * 0.7;
  });
  return (
    <group position={[2.3, 0, -0.3]}>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.1, 2.4, 0.1]} />
        <meshStandardMaterial color={c.field3} />
      </mesh>
      <group ref={arm} position={[0, 2.35, 0]}>
        <mesh position={[-0.5, 0, 0]}>
          <boxGeometry args={[1.7, 0.08, 0.08]} />
          <meshStandardMaterial color={c.field3} />
        </mesh>
        <mesh position={[-1.1, -0.35, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.7, 6]} />
          <meshStandardMaterial color={c.text} />
        </mesh>
        <mesh position={[-1.1, -0.75, 0]}>
          <boxGeometry args={[0.22, 0.12, 0.16]} />
          <meshStandardMaterial color={c.field2} />
        </mesh>
      </group>
    </group>
  );
}
