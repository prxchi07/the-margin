"use client";

import { Float } from "../kit";
import type { SceneProps } from "../kit";

/*
  General: an open notebook, a pencil and a glowing light bulb (an idea!). The bulb glows with today's focus, and each task done
  today writes a line in the notebook (up to 5).
*/
export default function Desk({ c, data }: SceneProps) {
  return (
    <group>
      <Float position={[-0.7, -0.4, 0]} seed={0} amount={0.05} spin={0.2}>
        <group rotation={[-1.0, 0, 0.15]}>
          <mesh position={[-0.52, 0, 0]} rotation={[0, 0.12, 0]}>
            <boxGeometry args={[1, 1.35, 0.05]} />
            <meshStandardMaterial color={c.surface} />
          </mesh>
          <mesh position={[0.52, 0, 0]} rotation={[0, -0.12, 0]}>
            <boxGeometry args={[1, 1.35, 0.05]} />
            <meshStandardMaterial color={c.surface} />
          </mesh>
          {[0.4, 0.2, 0, -0.2, -0.4].slice(0, data.tasksDone).map((y) => (
            <mesh key={y} position={[0.52, y, 0.035]} rotation={[0, -0.12, 0]}>
              <boxGeometry args={[0.8, 0.012, 0.005]} />
              <meshStandardMaterial color={c.field1} />
            </mesh>
          ))}
        </group>
      </Float>
      <Float position={[0.9, -0.2, 0.5]} seed={1} amount={0.08} spin={0.4}>
        <group rotation={[0, 0, -1]}>
          <mesh>
            <cylinderGeometry args={[0.07, 0.07, 1.3, 6]} />
            <meshStandardMaterial color={c.field2} />
          </mesh>
          <mesh position={[0, 0.75, 0]}>
            <coneGeometry args={[0.07, 0.22, 6]} />
            <meshStandardMaterial color={c.sticky} />
          </mesh>
          <mesh position={[0, -0.72, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.14, 12]} />
            <meshStandardMaterial color={c.danger} />
          </mesh>
        </group>
      </Float>
      <Float position={[1.5, 0.75, -0.4]} seed={2} amount={0.15} spin={0.3}>
        <mesh>
          <sphereGeometry args={[0.35, 24, 24]} />
          <meshStandardMaterial color={c.field2} emissive={c.field2} emissiveIntensity={0.1 + data.focus * 0.9} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, -0.42, 0]}>
          <cylinderGeometry args={[0.15, 0.17, 0.25, 16]} />
          <meshStandardMaterial color={c.border} metalness={0.8} />
        </mesh>
        <pointLight color={c.field2} intensity={0.3 + data.focus * 2.5} distance={3} />
      </Float>
    </group>
  );
}
