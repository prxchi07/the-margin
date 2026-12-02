"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Float, Spin, Stick } from "../kit";
import type { SceneProps } from "../kit";

/*
  Sciences: an atom with electrons racing round three tilted orbits, and a
  ball-and-stick molecule turning beside it. Electrons speed up with today's focus; the nucleus has one
  particle per streak day (2 to 6).
*/
export default function Laboratory({ c, data }: SceneProps) {
  return (
    <group>
      <Atom c={c} data={data} />
      <Float position={[1.6, -0.4, 0.2]} seed={1} amount={0.1} spin={0.8}>
        <Molecule c={c} />
      </Float>
      <Float position={[-1.7, -0.7, 0.4]} seed={2} amount={0.1} spin={0.6}>
        <Molecule c={c} small />
      </Float>
    </group>
  );
}

const ORBITS: [number, number, number][] = [
  [Math.PI / 2, 0, 0],
  [Math.PI / 2, Math.PI / 3, 0],
  [Math.PI / 2, -Math.PI / 3, 0],
];

function Atom({ c, data }: SceneProps) {
  const electrons = useRef<(THREE.Mesh | null)[]>([]);
  const time = useRef(0); // our own clock, so a change of speed never makes electrons jump
  useFrame((_, delta) => {
    time.current += delta * (0.4 + data.focus * 1.8);
    const t = time.current;
    electrons.current.forEach((mesh, i) => {
      if (!mesh) return;
      const angle = t * (1.4 + i * 0.3) + i * 2;
      // a point on a circle in the orbit's own (tilted) plane
      mesh.position.set(Math.cos(angle) * 1.05, Math.sin(angle) * 1.05, 0);
    });
  });
  const nucleus: [number, number, number][] = [[0, 0, 0], [0.13, 0.08, 0], [-0.12, 0.06, 0.05], [0.02, -0.12, 0.08], [0.05, 0.05, -0.13], [-0.07, -0.08, -0.08]];
  return (
    <Spin speed={0.15}>
      {nucleus.slice(0, Math.max(2, data.streak)).map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.12, 20, 20]} />
          <meshStandardMaterial color={i % 2 ? c.field1 : c.field2} roughness={0.3} />
        </mesh>
      ))}
      {ORBITS.map((rotation, i) => (
        <group key={i} rotation={rotation}>
          <mesh>
            <torusGeometry args={[1.05, 0.012, 8, 96]} />
            <meshStandardMaterial color={c.border} emissive={c.field1} emissiveIntensity={0.2} />
          </mesh>
          <mesh ref={(el) => { electrons.current[i] = el; }}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color={c.field3} emissive={c.field3} emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
    </Spin>
  );
}

function Molecule({ c, small = false }: { c: SceneProps["c"]; small?: boolean }) {
  const s = small ? 0.6 : 1;
  const atoms: [number, number, number][] = [[0, 0, 0], [0.45 * s, 0.3 * s, 0], [-0.45 * s, 0.3 * s, 0], [0, -0.5 * s, 0.1]];
  return (
    <group>
      {atoms.slice(1).map((p, i) => <Stick key={i} from={atoms[0]} to={p} radius={0.035 * s} color={c.border} />)}
      {atoms.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[(i === 0 ? 0.2 : 0.13) * s, 20, 20]} />
          <meshStandardMaterial color={i === 0 ? c.field2 : c.field1} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}
