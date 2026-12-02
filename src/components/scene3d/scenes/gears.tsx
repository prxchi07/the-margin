"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Float } from "../kit";
import type { SceneProps } from "../kit";

/*
  Mechanical: meshing gears that turn faster the more you focused today, and a
  pressure gauge whose needle shows how much of the syllabus is done.
*/
export default function Gears({ c, data }: SceneProps) {
  const speed = 0.15 + data.focus * 1.2;
  return (
    <group rotation={[0, -0.25, 0]}>
      {/* Meshing gears turn opposite ways, and a gear with half the teeth turns twice as fast */}
      <Gear position={[-1.05, 0, 0]} teeth={20} speed={speed} color={c.field2} />
      <Gear position={[0.5, 0.05, 0]} teeth={10} speed={-speed * 2} phase={Math.PI / 10} color={c.field1} />
      <Gear position={[0.9, -0.87, 0]} teeth={10} speed={speed * 2} color={c.field3} />
      <Float position={[1.55, 0.75, 0.2]} seed={1} amount={0.05} spin={0.15}>
        <Gauge value={data.coverage} c={c} />
      </Float>
    </group>
  );
}

function Gear({ position, teeth, speed, phase = 0, color }: { position: [number, number, number]; teeth: number; speed: number; phase?: number; color: string }) {
  const ref = useRef<THREE.Group>(null);
  const radius = teeth * 0.05;
  const geometry = useMemo(() => {
    // Walk round the circle in quarter-tooth steps: two steps out, two steps in
    const shape = new THREE.Shape();
    const steps = teeth * 4;
    for (let i = 0; i < steps; i++) {
      const r = i % 4 < 2 ? radius + 0.07 : radius - 0.06;
      const angle = (i / steps) * Math.PI * 2;
      const [x, y] = [Math.cos(angle) * r, Math.sin(angle) * r];
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, radius * 0.35, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 });
    g.translate(0, 0, -0.11);
    return g;
  }, [teeth, radius]);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.z += delta * speed;
  });
  return (
    <group position={position}>
      <group ref={ref} rotation={[0, 0, phase]}>
        <mesh geometry={geometry}>
          <meshStandardMaterial color={color} metalness={0.1} roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
}

function Gauge({ value, c }: { value: number; c: SceneProps["c"] }) {
  const angle = 2.2 - value * 4.4; // from lower left (0%) round to lower right (100%)
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.1, 40]} />
        <meshStandardMaterial color={c.surface} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.55, 0.05, 12, 48]} />
        <meshStandardMaterial color={c.border} metalness={0.8} roughness={0.25} />
      </mesh>
      <group rotation={[0, 0, angle]}>
        <mesh position={[0, 0.18, 0.08]}>
          <boxGeometry args={[0.04, 0.4, 0.02]} />
          <meshStandardMaterial color={c.danger} />
        </mesh>
      </group>
    </group>
  );
}
