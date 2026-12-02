"use client";

import { Float, Spin } from "../kit";
import type { SceneProps } from "../kit";

/*
  Management: a fanned stack of pitch-deck slides (the front one has a bar
  chart), a target with a dart that lands nearer the middle the more you focused
  today, and bars for your last four days of focus.
*/
export default function Boardroom({ c, data }: SceneProps) {
  const recent = data.bars.slice(-4);
  const most = Math.max(30, ...recent);
  const miss = 0.55 * (1 - data.focus); // how far the dart is from the bullseye
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <Float key={i} seed={i} position={[-0.9 + i * 0.25, 0.25 - i * 0.1, -0.6 + i * 0.35]} amount={0.06} spin={0.15}>
          <group rotation={[0, 0.45, 0]}>
            <mesh>
              <boxGeometry args={[1.6, 1, 0.03]} />
              <meshStandardMaterial color={c.surface} />
            </mesh>
            <mesh position={[0, 0.38, 0.02]}>
              <boxGeometry args={[1.2, 0.08, 0.01]} />
              <meshStandardMaterial color={i === 2 ? c.field1 : c.border} />
            </mesh>
            {i === 2 &&
              recent.map((minutes) => 0.08 + (minutes / most) * 0.55).map((h, b) => (
                <mesh key={b} position={[-0.45 + b * 0.3, -0.38 + h / 2, 0.03]}>
                  <boxGeometry args={[0.18, h, 0.02]} />
                  <meshStandardMaterial color={b === 3 ? c.field2 : c.field1} />
                </mesh>
              ))}
          </group>
        </Float>
      ))}
      <Float position={[1.55, 0.2, 0]} seed={3} amount={0.08} spin={0.4}>
        {[0.6, 0.42, 0.24].map((r, i) => (
          <mesh key={r}>
            <torusGeometry args={[r, 0.06, 12, 48]} />
            <meshStandardMaterial color={i % 2 ? c.surface : c.field2} />
          </mesh>
        ))}
        <mesh>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial color={c.field2} />
        </mesh>
        <group position={[miss * 0.8 + 0.12, miss * 0.6 + 0.12, 0.35]} rotation={[0.6, 0, -0.8]}>
          <mesh>
            <cylinderGeometry args={[0.025, 0.025, 0.6, 8]} />
            <meshStandardMaterial color={c.text} />
          </mesh>
          <mesh position={[0, -0.35, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.05, 0.12, 10]} />
            <meshStandardMaterial color={c.border} metalness={0.8} />
          </mesh>
        </group>
      </Float>
      <Spin position={[0.4, -1.05, 0.6]} speed={0.2}>
        {recent.map((minutes) => 0.1 + (minutes / most) * 0.65).map((h, i) => (
          <mesh key={i} position={[-0.45 + i * 0.3, h / 2, 0]}>
            <boxGeometry args={[0.2, h, 0.2]} />
            <meshStandardMaterial color={i === 3 ? c.field3 : c.field1} />
          </mesh>
        ))}
      </Spin>
    </group>
  );
}
