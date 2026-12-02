"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Float } from "../kit";
import type { SceneProps } from "../kit";

/*
  Commerce: a 3D candlestick chart made from YOUR last 7 days of focus
  (green when you studied more than the day before, red when less), a stack
  of coins (one per streak day, up to 10), and an arrow that points up or down
  with your focus compared to yesterday.
*/
export default function Market({ c, data }: SceneProps) {
  const max = Math.max(30, ...data.bars);
  return (
    <group>
      <group position={[-1.6, -1.1, 0]}>
        {data.bars.map((minutes, i) => {
          const height = 0.15 + (minutes / max) * 1.8;
          const up = i === 0 || minutes >= data.bars[i - 1];
          return <Candle key={i} x={i * 0.42} height={height} color={up ? c.field1 : c.field2} delay={i * 0.12} c={c} />;
        })}
      </group>
      <Float position={[1.55, -0.75, 0.3]} seed={1} amount={0.05} spin={0.6}>
        {Array.from({ length: Math.min(10, data.streak) }, (_, i) => (
          <mesh key={i} position={[(i % 2) * 0.03, i * 0.11, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.09, 32]} />
            <meshStandardMaterial color={c.field3} metalness={0.25} roughness={0.35} />
          </mesh>
        ))}
      </Float>
      <Float position={[1.2, 0.8, -0.3]} seed={2} amount={0.12} spin={0.3}>
        <group rotation={[0, 0, (data.bars.at(-1) ?? 0) >= (data.bars.at(-2) ?? 0) ? -0.75 : -2.4]}>
          <mesh>
            <cylinderGeometry args={[0.06, 0.06, 1.1, 12]} />
            <meshStandardMaterial color={c.field1} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <coneGeometry args={[0.17, 0.3, 20]} />
            <meshStandardMaterial color={c.field1} emissive={c.field1} emissiveIntensity={0.25} />
          </mesh>
        </group>
      </Float>
    </group>
  );
}

// One candle: a body that grows up from the floor when the scene appears, plus a thin wick
function Candle({ x, height, color, delay, c }: { x: number; height: number; color: string; delay: number; c: SceneProps["c"] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const grow = THREE.MathUtils.clamp((clock.getElapsedTime() - delay) * 1.5, 0.01, 1);
    ref.current.scale.y = THREE.MathUtils.lerp(ref.current.scale.y, grow, 0.1);
  });
  return (
    <group ref={ref} position={[x, 0, 0]} scale={[1, 0.01, 1]}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[0.24, height, 0.24]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[0.03, height + 0.35, 0.03]} />
        <meshStandardMaterial color={c.text} />
      </mesh>
    </group>
  );
}
