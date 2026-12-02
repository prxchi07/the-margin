"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Float, Spin, Stick } from "../kit";
import type { SceneProps } from "../kit";

/*
  Medical: a turning DNA helix, a beating heart, a stethoscope and floating
  capsules. The heart beats faster as the next exam gets close, coloured DNA
  rungs = syllabus covered, capsules = flashcards due (up to 6).
*/
export default function Clinic({ c, data }: SceneProps) {
  return (
    <group>
      <Spin position={[-1.5, 0, 0]} speed={0.5}>
        <Helix c={c} coverage={data.coverage} />
      </Spin>
      <Float position={[0.15, 0.15, 0.3]} seed={1} amount={0.08}>
        <Heart color={c.field1} rate={1 + data.pressure} />
      </Float>
      <Float position={[1.55, -0.2, 0]} seed={2} amount={0.06} spin={0.3}>
        <Stethoscope c={c} />
      </Float>
      {Array.from({ length: Math.min(6, data.cardsDue) }, (_, i) => (
        <Float key={i} seed={i * 2} position={[-0.9 + i * 0.5, -1.15 + (i % 2) * 0.2, 0.6]} amount={0.12} spin={1.2}>
          <mesh rotation={[0, 0, 1 + i]}>
            <capsuleGeometry args={[0.1, 0.3, 8, 16]} />
            <meshStandardMaterial color={i % 2 ? c.field3 : c.field2} roughness={0.3} />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function Helix({ c, coverage }: { c: SceneProps["c"]; coverage: number }) {
  const pairs = Array.from({ length: 14 }, (_, i) => {
    const angle = i * 0.55;
    const y = (i - 6.5) * 0.17;
    const a: [number, number, number] = [Math.cos(angle) * 0.45, y, Math.sin(angle) * 0.45];
    const b: [number, number, number] = [-a[0], y, -a[2]];
    return { a, b };
  });
  return (
    <group>
      {pairs.map(({ a, b }, i) => (
        <group key={i}>
          <mesh position={a}>
            <sphereGeometry args={[0.07, 14, 14]} />
            <meshStandardMaterial color={c.field1} />
          </mesh>
          <mesh position={b}>
            <sphereGeometry args={[0.07, 14, 14]} />
            <meshStandardMaterial color={c.field3} />
          </mesh>
          <Stick from={a} to={b} radius={0.02} color={i < Math.round(pairs.length * coverage) ? c.field2 : c.border} />
        </group>
      ))}
    </group>
  );
}

// A heart shape (drawn with curves, then given depth) that beats like a pulse
function Heart({ color, rate }: { color: string; rate: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.35);
    s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4 });
    g.center();
    return g;
  }, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() * rate) % 1; // rate 1 = 60 beats a minute, 2 = 120
    // two quick beats, then rest ("lub-dub")
    const beat = 1 + (t < 0.12 ? Math.sin((t / 0.12) * Math.PI) * 0.12 : t > 0.2 && t < 0.3 ? Math.sin(((t - 0.2) / 0.1) * Math.PI) * 0.07 : 0);
    ref.current.scale.setScalar(beat);
  });
  return (
    <mesh ref={ref} geometry={geometry}>
      <meshStandardMaterial color={color} roughness={0.35} emissive={color} emissiveIntensity={0.15} />
    </mesh>
  );
}

// Tubes along a curve for the ear pieces and the hose, plus the chest piece
function Stethoscope({ c }: { c: SceneProps["c"] }) {
  const hose = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, 0.8, 0), new THREE.Vector3(-0.35, 0.2, 0.1), new THREE.Vector3(0, -0.2, 0.2), new THREE.Vector3(0.3, -0.5, 0), new THREE.Vector3(0.35, -0.85, 0)]), 40, 0.04, 8),
    [],
  );
  const ears = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.55, 1.2, 0), new THREE.Vector3(-0.45, 0.85, 0), new THREE.Vector3(-0.3, 0.8, 0), new THREE.Vector3(-0.15, 0.85, 0), new THREE.Vector3(-0.05, 1.2, 0)]), 30, 0.03, 8),
    [],
  );
  return (
    <group scale={0.95}>
      <mesh geometry={hose}>
        <meshStandardMaterial color={c.text} roughness={0.4} />
      </mesh>
      <mesh geometry={ears}>
        <meshStandardMaterial color={c.border} metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0.35, -0.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.08, 32]} />
        <meshStandardMaterial color={c.border} metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0.35, -0.95, 0.05]}>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial color={c.field1} />
      </mesh>
    </group>
  );
}
