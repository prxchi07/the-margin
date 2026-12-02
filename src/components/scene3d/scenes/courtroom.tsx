"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Float } from "../kit";
import type { SceneProps } from "../kit";

/*
  Law: scales of justice that TIP with your attendance (balanced when you're
  safe, sinking on the risky side when you're not), a gavel that taps, and
  courthouse columns behind. The pile of case files = tasks still due.
*/
export default function Courtroom({ c, data }: SceneProps) {
  return (
    <group>
      {[-2, -1.2, 1.2, 2].map((x) => (
        <group key={x} position={[x, -0.1, -1.2]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.18, 2.6, 18]} />
            <meshStandardMaterial color={c.surface} roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[0.5, 0.12, 0.5]} />
            <meshStandardMaterial color={c.border} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: Math.min(8, data.tasksLeft) }, (_, i) => (
        <mesh key={i} position={[-1.65, -1.15 + i * 0.1, 0.5]} rotation={[0, i * 0.35, 0]}>
          <boxGeometry args={[0.7, 0.08, 0.5]} />
          <meshStandardMaterial color={[c.field1, c.field2, c.field3][i % 3]} />
        </mesh>
      ))}
      <Scales c={c} balance={data.balance} />
      <Float position={[1.45, -0.9, 0.6]} seed={1} amount={0.04} spin={0.2}>
        <Gavel c={c} />
      </Float>
    </group>
  );
}

function Scales({ c, balance }: { c: SceneProps["c"]; balance: number }) {
  const beam = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  // In trouble (balance < 0) → tip towards the "risk" pan; safe → nearly level
  const target = -balance * 0.28;
  useFrame(({ clock }) => {
    if (!beam.current || !left.current || !right.current) return;
    const angle = target + Math.sin(clock.getElapsedTime() * 1.2) * 0.03; // a little sway
    beam.current.rotation.z = THREE.MathUtils.lerp(beam.current.rotation.z, angle, 0.05);
    const a = beam.current.rotation.z;
    // The pans hang from the beam's ends, so move them with the beam
    left.current.position.set(-0.9 * Math.cos(a), 0.9 - 0.9 * Math.sin(a) - 0.55, 0);
    right.current.position.set(0.9 * Math.cos(a), 0.9 + 0.9 * Math.sin(a) - 0.55, 0);
  });
  const pan = (ref: React.RefObject<THREE.Group | null>, color: string) => (
    <group ref={ref}>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.55, 6]} />
        <meshStandardMaterial color={c.border} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.38, 0.28, 0.08, 32]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.25} />
      </mesh>
    </group>
  );
  return (
    <group position={[-0.25, -0.2, 0]}>
      <mesh position={[0, -0.9, 0]}>
        <cylinderGeometry args={[0.45, 0.55, 0.15, 32]} />
        <meshStandardMaterial color={c.field1} metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.05, 0.07, 1.85, 16]} />
        <meshStandardMaterial color={c.field3} metalness={0.8} roughness={0.2} />
      </mesh>
      <group ref={beam} position={[0, 0.9, 0]}>
        <mesh>
          <boxGeometry args={[1.85, 0.06, 0.06]} />
          <meshStandardMaterial color={c.field3} metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
      {pan(left, c.field3)}
      {pan(right, c.field2)}
    </group>
  );
}

function Gavel({ c }: { c: SceneProps["c"] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() % 3;
    ref.current.rotation.z = t < 0.25 ? -Math.sin((t / 0.25) * Math.PI) * 0.5 : 0; // a tap every 3 seconds
  });
  return (
    <group>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.1, 28]} />
        <meshStandardMaterial color={c.field1} />
      </mesh>
      <group ref={ref} position={[0.3, 0.05, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.13, 0.13, 0.45, 20]} />
          <meshStandardMaterial color={c.field1} roughness={0.5} />
        </mesh>
        <mesh position={[0.4, 0.05, 0]} rotation={[0, 0, -0.2]}>
          <cylinderGeometry args={[0.035, 0.035, 0.75, 10]} />
          <meshStandardMaterial color={c.field1} roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}
