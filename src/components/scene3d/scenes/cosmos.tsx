"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Copies, type SceneProps } from "../kit";

/*
  Physics and beyond: a solar system. One planet per subject (bigger = more of
  its syllabus done, red = attendance too low), a sun that swells with today's
  focus, and a comet that comes closer as the next exam does.
*/
export default function Cosmos({ c, data }: SceneProps) {
  const subjects = data.subjects.slice(0, 7);
  const stars = useMemo(
    () => Array.from({ length: 40 }, (_, i) => ({ position: [Math.sin(i * 12.9) * 3.4, Math.cos(i * 7.3) * 1.9, -2 - (i % 5) * 0.2] as [number, number, number], color: c.field2 })),
    [c.field2],
  );
  return (
    <group>
      <Copies items={stars}>
        <sphereGeometry args={[0.024, 6, 6]} />
      </Copies>
      <group rotation={[0.45, 0, 0.12]}>
        <mesh scale={0.8 + data.focus * 0.5}>
          <sphereGeometry args={[0.36, 32, 32]} />
          <meshStandardMaterial color={c.field2} emissive={c.field2} emissiveIntensity={0.6 + data.focus * 0.5} />
        </mesh>
        <pointLight color={c.field2} intensity={4} distance={6} />
        {subjects.map((subject, i) => (
          <Planet
            key={subject.id}
            radius={0.75 + i * 0.26}
            size={0.07 + subject.coverage * 0.1}
            speed={0.9 / (1 + i * 0.45)}
            start={i * 2.1}
            color={subject.level === "low" ? c.danger : [c.field1, c.field3, c.accent][i % 3]}
            ring={c.border}
          />
        ))}
      </group>
      {data.examDays !== null && <Comet pressure={data.pressure} c={c} />}
    </group>
  );
}

function Planet({ radius, size, speed, start, color, ring }: { radius: number; size: number; speed: number; start: number; color: string; ring: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const angle = clock.getElapsedTime() * speed + start;
    ref.current?.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  });
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.006, 6, 80]} />
        <meshBasicMaterial color={ring} />
      </mesh>
      <mesh ref={ref}>
        <sphereGeometry args={[size, 24, 24]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Comet({ pressure, c }: { pressure: number; c: SceneProps["c"] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const sway = Math.sin(clock.getElapsedTime() * 0.8) * 0.08;
    // Far top-right when the exam is two weeks away, next to the sun on the day
    ref.current?.position.set(2.5 - pressure * 1.6, 1.35 - pressure * 0.6 + sway, 0.4);
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial color={c.danger} emissive={c.danger} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.28, 0.12, 0]} rotation={[0, 0, -1.17]}>
        <coneGeometry args={[0.08, 0.55, 14]} />
        <meshStandardMaterial color={c.danger} transparent opacity={0.4} />
      </mesh>
    </group>
  );
}
