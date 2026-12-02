"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneData } from "@/lib/sceneData";
import { onCelebrate } from "@/lib/celebrate";

/*
  Small building blocks shared by the 3D scenes.
  (In React Three Fiber, <mesh>, <boxGeometry>… are three.js objects written
  as JSX; useFrame runs a function on every animation frame, ~60 times a second.)
*/

/** The colours a scene uses, read from the page's CSS tokens (so scenes follow the theme and field). */
export type SceneColors = {
  field1: string;
  field2: string;
  field3: string;
  accent: string;
  text: string;
  surface: string;
  muted: string;
  border: string;
  screen: string;
  danger: string;
  sticky: string;
};

export type SceneProps = { c: SceneColors; data: SceneData };

/** Gently bobs and turns its children, each at its own pace (`seed`). */
export function Float({ children, seed = 0, amount = 0.12, spin = 0.2, position = [0, 0, 0] as [number, number, number] }: {
  children: React.ReactNode;
  seed?: number;
  amount?: number;
  spin?: number;
  position?: [number, number, number];
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() + seed;
    ref.current.position.y = position[1] + Math.sin(t * 1.1) * amount;
    ref.current.rotation.y = Math.sin(t * 0.4) * spin;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

/** A thin rod from point A to point B (for graph edges, chains, molecule bonds). */
export function Stick({ from, to, radius = 0.03, color }: { from: [number, number, number]; to: [number, number, number]; radius?: number; color: string }) {
  // Work out the rod's middle, length and direction once (useMemo = cache until inputs change)
  const { mid, length, quaternion } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid: a.add(b).multiplyScalar(0.5), length: dir.length(), quaternion: q };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 8]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

export type Copy = { position: [number, number, number]; scale?: [number, number, number]; rotation?: THREE.Quaternion; color: string };

/**
 * Many copies of ONE shape, drawn in a single draw call ("instancing").
 * 100 separate <mesh>es = 100 requests to the graphics chip every frame; this
 * is one. Pass the shape as the child: <Copies items={…}><sphereGeometry /></Copies>
 */
export function Copies({ items, children }: { items: Copy[]; children: React.ReactNode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const helper = new THREE.Object3D(); // only used to work out each copy's position/turn/size
    const color = new THREE.Color();
    items.forEach((item, i) => {
      helper.position.set(...item.position);
      helper.scale.set(...(item.scale ?? [1, 1, 1]));
      helper.quaternion.copy(item.rotation ?? new THREE.Quaternion());
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
      mesh.setColorAt(i, color.set(item.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere(); // three.js skips drawing things it thinks are off-screen; tell it the real size
  }, [items]);
  if (items.length === 0) return null;
  return (
    // key: a different number of copies needs a new mesh (its size is fixed when created)
    <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]}>
      {children}
      <meshLambertMaterial /> {/* simpler shading than Standard: cheaper to draw */}
    </instancedMesh>
  );
}

/** A thin rod from A to B as a Copy (for <Copies> with a 1-unit cylinder). */
export function rod(from: [number, number, number], to: [number, number, number], radius: number, color: string): Copy {
  const a = new THREE.Vector3(...from);
  const direction = new THREE.Vector3(...to).sub(a);
  const middle = a.clone().addScaledVector(direction, 0.5);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return { position: [middle.x, middle.y, middle.z], scale: [radius, direction.length(), radius], rotation, color };
}

/** A small glowing light that blinks (server LEDs, monitors). */
export function Blinker({ position, color, speed = 2, seed = 0 }: { position: [number, number, number]; color: string; speed?: number; seed?: number }) {
  const material = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (material.current) material.current.emissiveIntensity = Math.sin(clock.getElapsedTime() * speed + seed * 2.3) > 0 ? 2.2 : 0.15;
  });
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.04, 12, 12]} />
      <meshStandardMaterial ref={material} color={color} emissive={color} emissiveIntensity={1} />
    </mesh>
  );
}

/** Turns its children slowly around the vertical axis. */
export function Spin({ children, speed = 0.3, position = [0, 0, 0] as [number, number, number] }: { children: React.ReactNode; speed?: number; position?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * speed;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

/** Its children rise from the floor when the scene appears. */
export function Grow({ children, delay = 0, position }: { children: React.ReactNode; delay?: number; position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const grown = (clock.getElapsedTime() - delay) * 1.2;
    ref.current.scale.y = THREE.MathUtils.clamp(1 - (1 - grown) ** 3, 0.01, 1); // fast, then settling
  });
  return (
    // Starts at full height (not 0): with "reduce motion" only one frame is ever drawn
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

const SPARKS = 28;

/** A burst of sparks from the middle of the scene whenever something is celebrated. */
export function Celebration({ c }: { c: SceneColors }) {
  const group = useRef<THREE.Group>(null);
  const age = useRef(Infinity); // seconds since the burst started (Infinity = nothing to show)
  useEffect(() => onCelebrate(() => { age.current = 0; }), []);
  useFrame((_, delta) => {
    if (!group.current) return;
    age.current += delta;
    const t = age.current;
    group.current.visible = t < 1.8;
    if (t >= 1.8) return;
    group.current.children.forEach((spark, i) => {
      const angle = i * 2.4; // the golden angle spreads points evenly
      const reach = (1 + (i % 4) * 0.35) * Math.min(1.8, t * 1.6);
      spark.position.set(Math.cos(angle) * reach, Math.sin(angle) * reach * 0.8 + t - t * t * 1.1, 0.8 + Math.sin(i) * 0.5);
      spark.scale.setScalar(Math.max(0.01, 1 - t / 1.8));
      spark.rotation.set(t * 4 + i, t * 3, 0);
    });
  });
  return (
    <group ref={group} visible={false}>
      {Array.from({ length: SPARKS }, (_, i) => {
        const color = [c.field1, c.field2, c.field3, c.sticky][i % 4];
        return (
          <mesh key={i}>
            <octahedronGeometry args={[0.1]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
          </mesh>
        );
      })}
    </group>
  );
}
