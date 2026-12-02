"use client";

import { Blinker, Float, Spin, Stick } from "../kit";
import type { SceneProps } from "../kit";

/*
  Engineering: a server rack with blinking lights, a laptop with glowing
  lines of code, and a git branch graph floating above. Commits = streak days, lines of code = tasks done today,
  green server lights = syllabus covered (the red one: attendance trouble).
*/
export default function Datacenter({ c, data }: SceneProps) {
  const commits: [number, number, number][] = [[-1.6, 0, 0], [-0.8, 0, 0], [0, 0, 0], [0.8, 0, 0], [1.6, 0, 0]];
  const branch: [number, number, number][] = [[-0.4, 0.45, 0], [0.4, 0.45, 0]];
  const codeLines = [0.9, 0.6, 1.0, 0.45, 0.75, 0.55].slice(0, data.tasksDone);
  const serversLit = Math.round(data.coverage * 4);
  return (
    <group>
      {/* Server rack */}
      <group position={[-1.35, -0.35, 0]} rotation={[0, 0.55, 0]}>
        <mesh>
          <boxGeometry args={[1.1, 2.3, 0.9]} />
          <meshStandardMaterial color={c.screen} metalness={0.4} roughness={0.5} />
        </mesh>
        {[0.75, 0.3, -0.15, -0.6].map((y, i) => (
          <group key={y} position={[0, y, 0.46]}>
            <mesh>
              <boxGeometry args={[0.95, 0.34, 0.04]} />
              <meshStandardMaterial color={c.border} metalness={0.3} />
            </mesh>
            <Blinker position={[-0.36, 0, 0.03]} color={i < serversLit ? c.field1 : c.muted} seed={i} />
            <Blinker position={[-0.26, 0, 0.03]} color={i === 2 && data.balance < 0 ? c.danger : c.field2} seed={i + 4} speed={3} />
            {[0, 1, 2, 3, 4].map((v) => (
              <mesh key={v} position={[0.05 + v * 0.07, 0, 0.03]}>
                <boxGeometry args={[0.035, 0.22, 0.01]} />
                <meshStandardMaterial color={c.muted} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Laptop with code on the screen */}
      <Float position={[1.2, -0.55, 0.4]} seed={1} amount={0.06} spin={0.15}>
        <group rotation={[0.15, -0.55, 0]}>
          <mesh>
            <boxGeometry args={[1.5, 0.06, 1]} />
            <meshStandardMaterial color={c.border} metalness={0.6} roughness={0.3} />
          </mesh>
          <group position={[0, 0.5, -0.48]} rotation={[-0.25, 0, 0]}>
            <mesh>
              <boxGeometry args={[1.5, 0.95, 0.05]} />
              <meshStandardMaterial color={c.screen} />
            </mesh>
            {codeLines.map((width, i) => (
              <mesh key={i} position={[-0.6 + width / 2 + (i % 3) * 0.08, 0.32 - i * 0.12, 0.03]}>
                <boxGeometry args={[width, 0.045, 0.01]} />
                <meshStandardMaterial color={i % 2 ? c.field1 : c.field2} emissive={i % 2 ? c.field1 : c.field2} emissiveIntensity={0.9} />
              </mesh>
            ))}
          </group>
        </group>
      </Float>

      {/* Git graph: main line + a feature branch that merges back */}
      <Float position={[0, 1.45, -0.6]} seed={2} amount={0.08} spin={0.25}>
        {commits.slice(0, -1).map((p, i) => <Stick key={i} from={p} to={commits[i + 1]} color={c.field1} />)}
        <Stick from={commits[1]} to={branch[0]} color={c.field2} />
        <Stick from={branch[0]} to={branch[1]} color={c.field2} />
        <Stick from={branch[1]} to={commits[3]} color={c.field2} />
        {[...commits, ...branch].map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.11, 20, 20]} />
            <meshStandardMaterial
              color={i >= commits.length ? c.field2 : i < data.streak ? c.field1 : c.muted}
              emissive={i >= commits.length ? c.field2 : c.field1}
              emissiveIntensity={i < data.streak ? 0.45 : 0}
            />
          </mesh>
        ))}
      </Float>

      {/* Floating bits (0s and 1s as little cubes) */}
      <Spin speed={0.25}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Float key={i} seed={i * 1.3} position={[Math.cos(i) * 2.4, Math.sin(i * 2) * 0.8, -1.2 + (i % 2) * 0.4]} amount={0.2} spin={1}>
            <mesh>
              <boxGeometry args={[0.12, 0.12, 0.12]} />
              <meshStandardMaterial color={i % 2 ? c.field3 : c.field1} />
            </mesh>
          </Float>
        ))}
      </Spin>
    </group>
  );
}
