"use client";

import { createContext, useContext, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { AccessoryId, Coat, Species } from "@/config/pets";
import { poseFor, type PetAction, type Pose } from "@/lib/pet";
import type { SceneColors } from "@/components/scene3d/kit";

/*
  The pet in 3D, built from rounded shapes according to its description in
  src/config/pets.ts. Parts hang from "joints" (groups), like a puppet: turning
  the head joint turns the ears, eyes and nose with it. Every frame we ask
  poseFor() where the joints should be and move them smoothly towards it.
*/

export type PetPart = "head" | "nose" | "tummy" | "tail";
export type Look = { x: number; y: number };

type PetModelProps = {
  species: Species;
  coat: Coat;
  accessory: AccessoryId;
  action: PetAction;
  actionId: number; // changes whenever an action (re)starts
  size: number; // grows with its stage
  look: React.RefObject<Look>; // where the cursor is, updated without re-rendering
  c: SceneColors;
  onTouch?: (part: PetPart) => void;
};

type V3 = [number, number, number];
const JOINTS = ["root", "hop", "body", "head", "eyeL", "eyeR", "smileL", "smileR", "jaw", "armL", "armR", "earL", "earR", "tail"] as const;
type Joints = Partial<Record<(typeof JOINTS)[number], THREE.Object3D>>;

/** Fur: a soft, matte material. */
const Fur = ({ color }: { color: string }) => <meshStandardMaterial color={color} roughness={0.85} />;

/** true = fewer triangles, for the small corner pet (you can't see the difference at that size). */
export const LiteDetail = createContext(false);

/** A ball squashed to any size: most of the animal is made of these. */
function Blob({ at, size, color, turn, detail = 28 }: { at?: V3; size: V3; color: string; turn?: V3; detail?: number }) {
  const lite = useContext(LiteDetail);
  const segments = lite ? Math.min(detail, 14) : detail;
  return (
    <mesh position={at} scale={size} rotation={turn}>
      <sphereGeometry args={[1, segments, segments]} />
      <Fur color={color} />
    </mesh>
  );
}

export default function PetModel({ species, coat, accessory, action, actionId, size, look, c, onTouch }: PetModelProps) {
  const puppet = useRef<THREE.Group>(null);
  const started = useRef({ id: -1, at: 0 });
  const wag = useRef(0); // the tail's own clock, so changing speed never makes it jump
  const has = (mark: Species["marks"][number]) => species.marks.includes(mark);

  useFrame(({ clock }, delta) => {
    const now = clock.getElapsedTime();
    if (started.current.id !== actionId) started.current = { id: actionId, at: now };
    const pose = poseFor(action, now - started.current.at, now, look.current ?? { x: 0, y: 0 });
    wag.current += Math.min(delta, 0.1) * pose.tail * 3;
    if (!puppet.current) return;
    // Find the joints by name (like puppet strings). Looked up each frame because a new animal has new parts.
    const joints: Joints = {};
    for (const name of JOINTS) joints[name] = puppet.current.getObjectByName(name);
    applyPose(joints, pose, Math.min(delta, 0.1), wag.current, species.wings);
  });

  const touch = (part: PetPart) => (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation(); // only the front-most part counts
    onTouch?.(part);
  };

  return (
    <group ref={puppet} scale={size}>
      {/* A soft shadow on the ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.05]}>
        <circleGeometry args={[0.85, 32]} />
        <meshBasicMaterial color="black" transparent opacity={0.13} depthWrite={false} />
      </mesh>

      {/* hop = up/down and full turns, around the middle of the body */}
      <group name="hop" position={[0, 1, 0]}>
        <group name="root" position={[0, -1, 0]}>
          <group name="body">
            <group onPointerDown={touch("tummy")}>
              <Blob at={[0, 0.68, 0]} size={[0.62, 0.72, 0.56]} color={coat.main} />
              {has("bib") && <Blob at={[0, 0.66, 0.16]} size={[0.44, 0.55, 0.45]} color={coat.light} />}
              {species.wings && <ChestFeathers coat={coat} />}
              {has("stripes") && [0.5, 0.75, 1.0].map((y) => <Blob key={y} at={[0, y, -0.14]} size={[0.5, 0.045, 0.45]} color={coat.dark} turn={[0.2, 0, 0]} detail={18} />)}
            </group>

            <Feet species={species} coat={coat} />
            <group name="tail" position={[0, 0.3, -0.45]} onPointerDown={touch("tail")}>
              <TailShape species={species} coat={coat} />
            </group>
            <group name="armL" position={[-0.38, 0.78, 0.3]}>
              <Arm species={species} coat={coat} side={-1} />
            </group>
            <group name="armR" position={[0.38, 0.78, 0.3]}>
              <Arm species={species} coat={coat} side={1} />
            </group>
            {accessory === "scarf" && <Scarf c={c} />}

            <group name="head" position={[0, 1.22, 0.06]}>
              <group onPointerDown={touch("head")}>
                <Blob at={[0, 0.42, 0]} size={[0.68, 0.6, 0.6]} color={coat.main} detail={36} />
                {has("cheeks") && [-1, 1].map((side) => <Blob key={side} at={[side * 0.36, 0.22, 0.24]} size={[0.3, 0.26, 0.3]} color={coat.light} turn={[0, side * 0.4, side * 0.3]} />)}
                {has("eyepatch") && <Blob at={[0.26, 0.46, 0.36]} size={[0.22, 0.25, 0.2]} color={coat.dark} turn={[0, 0.5, -0.2]} />}
                {has("mask") && [-1, 1].map((side) => (
                  <group key={side}>
                    <Blob at={[side * 0.26, 0.66, 0.38]} size={[0.14, 0.08, 0.14]} color={coat.light} turn={[0, side * 0.4, side * -0.4]} />
                    <Blob at={[side * 0.32, 0.22, 0.42]} size={[0.09, 0.22, 0.13]} color={coat.main} turn={[0.1, side * 0.5, side * 0.5]} />
                  </group>
                ))}
                {has("disc") && [-1, 1].map((side) => <Blob key={side} at={[side * 0.25, 0.44, 0.35]} size={[0.32, 0.34, 0.22]} color={coat.light} turn={[0, side * 0.3, 0]} />)}
                {has("stripes") && [-0.16, 0, 0.16].map((x) => <Blob key={x} at={[x, 0.86, 0.32]} size={[0.035, 0.13, 0.06]} color={coat.dark} turn={[-0.75, 0, -x]} detail={14} />)}
              </group>
              {([["earL", -1], ["earR", 1]] as const).map(([name, side]) => (
                <group key={name} name={name} position={earPlace(species, side)}>
                  <Ear species={species} coat={coat} side={side} tip={has("eartips")} />
                </group>
              ))}
              {([["eyeL", "smileL", -1], ["eyeR", "smileR", 1]] as const).map(([eye, smile, side]) => (
                <group key={eye} position={[side * 0.25, 0.43, species.wings ? 0.54 : 0.5]} rotation={[0, side * 0.32, 0]}>
                  <group name={eye}><Eye color={species.eye} big={species.wings} /></group>
                  <group name={smile} visible={false}>
                    <mesh rotation={[0, 0, 0]} position={[0, -0.04, 0.06]}>
                      <torusGeometry args={[0.1, 0.022, 8, 20, Math.PI]} />
                      <meshStandardMaterial color="#2a1f1c" />
                    </mesh>
                  </group>
                </group>
              ))}
              {/* Rosy cheeks */}
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * 0.44, 0.24, 0.45]} rotation={[0, side * 0.7, 0]} scale={[1, 0.6, 0.3]}>
                  <sphereGeometry args={[0.1, 14, 14]} />
                  <meshStandardMaterial color="#f08a94" transparent opacity={0.55} roughness={1} />
                </mesh>
              ))}
              <group onPointerDown={touch("nose")}>
                {species.snout > 0 ? <Snout species={species} coat={coat} /> : <Beak />}
              </group>
              <HeadWear accessory={action === "study" && accessory === "none" ? "glasses" : accessory} c={c} />
            </group>
          </group>
        </group>
      </group>

      {action === "study" && <Book c={c} />}
      {action === "happy" && <Hearts key={actionId} c={c} />}
      {action === "eat" && <Cookie key={actionId} />}
      {action === "play" && <Ball key={actionId} c={c} />}
    </group>
  );
}

/** Move every joint towards the pose. damp = "get closer each frame, at the same speed on any computer". */
function applyPose(j: Joints, pose: Pose, delta: number, wag: number, wings: boolean) {
  const damp = (from: number, to: number, speed = 11) => THREE.MathUtils.damp(from, to, speed, delta);
  if (!j.hop || !j.root || !j.body || !j.head || !j.tail) return;
  j.hop.position.y = 1 + damp(j.hop.position.y - 1, pose.y, 22);
  j.hop.rotation.set(pose.tumble, pose.spin, 0); // whole turns: set exactly, smoothing would turn it back again
  j.body.rotation.z = damp(j.body.rotation.z, pose.lean);
  j.body.scale.y = damp(j.body.scale.y, pose.squash, 14);
  j.body.scale.x = j.body.scale.z = 1 + (1 - j.body.scale.y) * 0.6; // squash down = spread out
  j.head.rotation.x = damp(j.head.rotation.x, pose.headX);
  j.head.rotation.y = damp(j.head.rotation.y, pose.headY);
  j.head.rotation.z = damp(j.head.rotation.z, pose.headZ);
  j.head.position.y = damp(j.head.position.y, 1.22 - pose.headDown);
  j.head.position.z = damp(j.head.position.z, 0.06 + pose.headDown * 0.7);
  for (const [eye, smile] of [[j.eyeL, j.smileL], [j.eyeR, j.smileR]]) {
    if (!eye || !smile) continue;
    const closed = pose.eyes < 0.1;
    eye.visible = !pose.smile;
    eye.scale.y = closed ? 0.12 : damp(eye.scale.y, pose.eyes, 30);
    smile.visible = pose.smile;
  }
  if (j.jaw) j.jaw.rotation.x = damp(j.jaw.rotation.x, pose.mouth * 0.5, 18);
  // Wings open sideways; front legs swing forward and up
  if (j.armL && j.armR) {
    if (wings) {
      j.armL.rotation.z = damp(j.armL.rotation.z, -pose.pawL * 0.8);
      j.armR.rotation.z = damp(j.armR.rotation.z, pose.pawR * 0.8 + pose.out * 0.5);
    } else {
      j.armL.rotation.x = damp(j.armL.rotation.x, -pose.pawL);
      j.armR.rotation.x = damp(j.armR.rotation.x, -pose.pawR);
      j.armR.rotation.z = damp(j.armR.rotation.z, pose.out);
    }
  }
  if (j.earL && j.earR) {
    j.earL.rotation.z = damp(j.earL.rotation.z, pose.ears, 16);
    j.earR.rotation.z = damp(j.earR.rotation.z, -pose.ears * 0.4, 16);
  }
  j.tail.rotation.y = Math.sin(wag) * 0.4;
}

// ---------------------------------------------------------------- face

function Eye({ color, big }: { color: string; big: boolean }) {
  return (
    <group scale={big ? 1.2 : 1}>
      <mesh scale={[1, 1.18, 0.5]}>
        <sphereGeometry args={[0.125, 24, 24]} />
        <meshStandardMaterial color={color} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.035]} scale={[0.72, 0.95, 0.42]}>
        <sphereGeometry args={[0.12, 20, 20]} />
        <meshStandardMaterial color="#1b1412" roughness={0.1} />
      </mesh>
      {/* Two white glints make it look alive */}
      <mesh position={[0.04, 0.055, 0.085]}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshBasicMaterial color="white" />
      </mesh>
      <mesh position={[-0.035, -0.045, 0.085]}>
        <sphereGeometry args={[0.015, 10, 10]} />
        <meshBasicMaterial color="white" />
      </mesh>
    </group>
  );
}

function Snout({ species, coat }: { species: Species; coat: Coat }) {
  const reach = 0.48 + species.snout * 0.12; // where the snout sits
  const length = 0.12 + species.snout * 0.14; // how far it sticks out
  const tip = reach + length;
  return (
    <group>
      <Blob at={[0, 0.24, reach]} size={[0.24, 0.17, length + 0.06]} color={coat.light} />
      <mesh position={[0, 0.3, tip + 0.01]} scale={[1.25, 0.85, 0.8]}>
        <sphereGeometry args={[0.065, 18, 18]} />
        <meshStandardMaterial color="#3a2422" roughness={0.25} />
      </mesh>
      {/* The "w" of the mouth */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.055, 0.215, tip - 0.015]} rotation={[0.15, 0, Math.PI]}>
          <torusGeometry args={[0.055, 0.011, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#3a2422" />
        </mesh>
      ))}
      {/* The jaw opens downwards, showing a tongue */}
      <group name="jaw" position={[0, 0.17, reach - 0.1]}>
        <Blob at={[0, -0.01, 0.12]} size={[0.15, 0.07, length + 0.02]} color={coat.light} />
        <Blob at={[0, 0.03, 0.14]} size={[0.08, 0.035, length]} color="#e87b86" detail={14} />
      </group>
      {["cat", "rabbit"].includes(species.id) && [-1, 1].flatMap((side) => [0, 1].map((i) => (
        <mesh key={`${side}${i}`} position={[side * 0.34, 0.25 - i * 0.07, reach + 0.1]} rotation={[0, side * 0.35, Math.PI / 2 + side * (i * 0.2 - 0.1)]}>
          <cylinderGeometry args={[0.006, 0.003, 0.36, 5]} />
          <meshStandardMaterial color="#f4efe8" />
        </mesh>
      )))}
    </group>
  );
}

function Beak() {
  return (
    <group position={[0, 0.28, 0.6]}>
      <mesh rotation={[2.1, 0, 0]} scale={[0.9, 1, 0.8]}>
        <coneGeometry args={[0.1, 0.24, 16]} />
        <meshStandardMaterial color="#e8a13a" roughness={0.4} />
      </mesh>
      <group name="jaw">
        <mesh position={[0, -0.07, 0]} rotation={[2.4, 0, 0]}>
          <coneGeometry args={[0.06, 0.13, 12]} />
          <meshStandardMaterial color="#c9822a" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- ears

function earPlace(species: Species, side: number): V3 {
  if (species.ears === "floppy") return [side * 0.56, 0.66, 0];
  if (species.ears === "long") return [side * 0.22, 0.92, -0.05];
  return [side * 0.4, 0.84, 0];
}

function Ear({ species, coat, side, tip }: { species: Species; coat: Coat; side: number; tip: boolean }) {
  const s = species.earSize;
  const pink = "#eba4a0";
  switch (species.ears) {
    case "pointed":
      return (
        <group rotation={[0, 0, -side * 0.35]} scale={s}>
          <mesh scale={[1, 1, 0.5]} position={[0, 0.14, 0]}><coneGeometry args={[0.24, 0.5, 24]} /><Fur color={coat.main} /></mesh>
          <mesh scale={[1, 1, 0.4]} position={[0, 0.11, 0.07]}><coneGeometry args={[0.15, 0.34, 20]} /><Fur color={pink} /></mesh>
          {tip && <mesh scale={[1, 1, 0.55]} position={[0, 0.3, 0]}><coneGeometry args={[0.1, 0.2, 18]} /><Fur color={coat.dark} /></mesh>}
        </group>
      );
    case "floppy":
      return (
        <group rotation={[0.1, 0, side * 0.35]} scale={s}>
          <Blob at={[side * 0.08, -0.22, 0.02]} size={[0.13, 0.36, 0.2]} color={coat.dark} />
        </group>
      );
    case "round":
      return (
        <group scale={s}>
          <Blob size={[0.24, 0.24, 0.11]} at={[side * 0.06, 0.04, 0]} color={tip ? coat.light : coat.main} turn={[0, 0, -side * 0.4]} />
          <Blob size={[0.15, 0.15, 0.1]} at={[side * 0.06, 0.03, 0.05]} color={coat.dark} turn={[0, 0, -side * 0.4]} />
        </group>
      );
    case "tufts":
      return (
        <mesh rotation={[-0.2, 0, -side * 0.5]} position={[0, 0.06, 0.1]} scale={[0.8, 1, 0.5]}><coneGeometry args={[0.15, 0.4, 16]} /><Fur color={coat.dark} /></mesh>
      );
    case "long":
      return (
        <group rotation={[-0.12, 0, -side * 0.16]} scale={s}>
          <Blob at={[0, 0.4, 0]} size={[0.13, 0.5, 0.09]} color={coat.main} />
          <Blob at={[0, 0.4, 0.05]} size={[0.07, 0.38, 0.06]} color={pink} />
        </group>
      );
  }
}

// ---------------------------------------------------------------- limbs

function Arm({ species, coat, side }: { species: Species; coat: Coat; side: number }) {
  if (species.wings) {
    return (
      <group position={[side * 0.14, 0, -0.26]}>
        <Blob at={[side * 0.06, -0.28, 0]} size={[0.13, 0.46, 0.34]} color={coat.dark} turn={[0.15, 0, side * 0.2]} />
        <Blob at={[side * 0.1, -0.2, 0.03]} size={[0.11, 0.32, 0.28]} color={coat.main} turn={[0.15, 0, side * 0.2]} />
      </group>
    );
  }
  const sock = species.marks.includes("socks") ? (species.ears === "round" || species.id === "fox" ? coat.dark : coat.light) : coat.main;
  return (
    <group rotation={[0, 0, side * -0.18]}>
      <mesh position={[0, -0.28, 0]}><capsuleGeometry args={[0.135, 0.4, 8, 18]} /><Fur color={species.ears === "round" ? coat.dark : coat.main} /></mesh>
      <Blob at={[0, -0.6, 0.05]} size={[0.16, 0.13, 0.2]} color={sock} />
      {[-0.06, 0.06].map((x) => (
        <mesh key={x} position={[x, -0.6, 0.235]} rotation={[0.2, 0, 0]}><capsuleGeometry args={[0.008, 0.05, 4, 6]} /><meshStandardMaterial color={coat.dark} /></mesh>
      ))}
    </group>
  );
}

function Feet({ species, coat }: { species: Species; coat: Coat }) {
  return (
    <group>
      {[-1, 1].map((side) =>
        species.wings ? (
          <group key={side} position={[side * 0.24, 0.06, 0.4]}>
            {[-0.09, 0, 0.09].map((x) => <Blob key={x} at={[x, 0, 0.05]} size={[0.045, 0.05, 0.13]} color="#e8a13a" turn={[0, x * 4, 0]} detail={14} />)}
          </group>
        ) : (
          <group key={side}>
            <Blob at={[side * 0.48, 0.3, 0.02]} size={[0.28, 0.32, 0.36]} color={coat.main} />
            <Blob at={[side * 0.52, 0.11, 0.36]} size={[0.17, 0.12, 0.25]} color={species.marks.includes("socks") ? (species.ears === "round" || species.id === "fox" ? coat.dark : coat.light) : coat.main} />
          </group>
        ),
      )}
    </group>
  );
}

function ChestFeathers({ coat }: { coat: Coat }) {
  return (
    <group>
      {[0, 1, 2].flatMap((row) => Array.from({ length: 4 - row }, (_, i) => (
        <Blob key={`${row}${i}`} at={[(i - (3 - row) / 2) * 0.17, 0.82 - row * 0.17, 0.57 - row * 0.005]} size={[0.07, 0.06, 0.04]} color={coat.main} detail={12} />
      )))}
    </group>
  );
}

function TailShape({ species, coat }: { species: Species; coat: Coat }) {
  // A curved tube for long tails, worked out once
  const slim = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.35, -0.1, -0.25), new THREE.Vector3(0.75, 0.1, -0.1), new THREE.Vector3(0.85, 0.5, 0.05), new THREE.Vector3(0.72, 0.8, 0.1)]), 40, 0.09, 12), []);
  switch (species.tail) {
    case "slim":
      return (
        <group>
          <mesh geometry={slim}><Fur color={coat.main} /></mesh>
          <Blob at={[0.72, 0.82, 0.1]} size={[0.1, 0.12, 0.1]} color={coat.dark} detail={16} />
        </group>
      );
    case "stub":
      return <Blob at={[0, 0.2, -0.12]} size={[0.1, 0.32, 0.1]} color={coat.main} turn={[-0.6, 0, 0]} />;
    case "puff":
      return <Blob at={[0, 0.02, -0.12]} size={[0.22, 0.22, 0.22]} color={coat.light} />;
    case "bushy":
      return (
        <group position={[0.35, 0.05, -0.1]} rotation={[0.1, 0, -0.75]}>
          <Blob at={[0.05, 0.4, 0]} size={[0.25, 0.55, 0.25]} color={coat.main} />
          <Blob at={[0.05, 0.82, 0]} size={[0.19, 0.28, 0.19]} color={coat.light} />
        </group>
      );
    case "ringed":
      return (
        <group position={[0.35, 0.02, -0.1]} rotation={[0.1, 0, -0.8]}>
          {Array.from({ length: 7 }, (_, i) => <Blob key={i} at={[0.02 * i, i * 0.16, 0]} size={[0.22 - Math.abs(i - 3) * 0.012, 0.13, 0.22 - Math.abs(i - 3) * 0.012]} color={i % 2 ? coat.light : i === 6 ? coat.dark : coat.main} detail={20} />)}
        </group>
      );
    case "feathers":
      return <group>{[-0.2, 0, 0.2].map((x) => <Blob key={x} at={[x, -0.12, -0.1]} size={[0.1, 0.26, 0.06]} color={coat.dark} turn={[0.6, 0, x * 1.5]} />)}</group>;
  }
}

// ---------------------------------------------------------------- things it wears and uses

function Scarf({ c }: { c: SceneColors }) {
  return (
    <group position={[0, 1.2, 0.06]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.92, 1]}><torusGeometry args={[0.42, 0.11, 14, 36]} /><Fur color={c.field1} /></mesh>
      <mesh position={[0.2, -0.28, 0.46]} rotation={[-0.2, 0, 0.12]}><boxGeometry args={[0.18, 0.46, 0.06]} /><Fur color={c.field1} /></mesh>
      <mesh position={[0.225, -0.46, 0.5]} rotation={[-0.2, 0, 0.12]}><boxGeometry args={[0.19, 0.06, 0.07]} /><Fur color={c.field2} /></mesh>
    </group>
  );
}

function HeadWear({ accessory, c }: { accessory: AccessoryId; c: SceneColors }) {
  switch (accessory) {
    case "glasses":
      return (
        <group position={[0, 0.43, 0.63]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.24, 0, 0]} rotation={[0, side * 0.2, 0]}><torusGeometry args={[0.17, 0.02, 10, 32]} /><meshStandardMaterial color={c.field1} metalness={0.3} roughness={0.3} /></mesh>
          ))}
          <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0.02, 0.02]}><cylinderGeometry args={[0.018, 0.018, 0.16, 8]} /><meshStandardMaterial color={c.field1} /></mesh>
        </group>
      );
    case "cap":
      return (
        <group position={[0, 1.02, 0]} rotation={[-0.08, 0.2, 0.06]}>
          <mesh position={[0, -0.04, 0]}><cylinderGeometry args={[0.34, 0.38, 0.18, 28]} /><Fur color={c.text} /></mesh>
          <mesh position={[0, 0.08, 0]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[0.8, 0.04, 0.8]} /><Fur color={c.text} /></mesh>
          <mesh position={[0.5, -0.06, 0.1]}><cylinderGeometry args={[0.012, 0.012, 0.28, 6]} /><meshStandardMaterial color={c.field2} /></mesh>
          <mesh position={[0.5, -0.24, 0.1]}><coneGeometry args={[0.045, 0.14, 10]} /><meshStandardMaterial color={c.field2} /></mesh>
        </group>
      );
    case "bow":
      return (
        <group position={[0.36, 0.9, 0.2]} rotation={[0, 0.3, -0.4]}>
          {[-1, 1].map((side) => <mesh key={side} position={[side * 0.14, 0, 0]} rotation={[0, 0, side * Math.PI / 2]} scale={[1, 1, 0.5]}><coneGeometry args={[0.14, 0.24, 16]} /><Fur color={c.field3} /></mesh>)}
          <Blob size={[0.07, 0.07, 0.07]} color={c.field3} detail={14} />
        </group>
      );
    case "headphones":
      return (
        <group position={[0, 0.48, 0]}>
          <mesh><torusGeometry args={[0.7, 0.045, 10, 40, Math.PI]} /><meshStandardMaterial color={c.text} roughness={0.4} /></mesh>
          {[-1, 1].map((side) => <mesh key={side} position={[side * 0.7, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.14, 24]} /><meshStandardMaterial color={c.field1} roughness={0.4} /></mesh>)}
        </group>
      );
    default:
      return null;
  }
}

function Book({ c }: { c: SceneColors }) {
  const page = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    // A page turns over every 7 seconds
    const t = clock.getElapsedTime() % 7;
    if (page.current) page.current.rotation.y = t < 0.8 ? -(t / 0.8) * Math.PI : 0;
  });
  return (
    <group position={[0, 0.3, 0.98]} rotation={[-0.9, 0, 0]}>
      {[-1, 1].map((side) => (
        <group key={side} rotation={[0, side * -0.14, 0]}>
          <mesh position={[side * 0.3, 0, -0.02]}><boxGeometry args={[0.6, 0.72, 0.03]} /><Fur color={c.field1} /></mesh>
          <mesh position={[side * 0.28, 0, 0.015]}><boxGeometry args={[0.52, 0.64, 0.04]} /><Fur color="#fdfaf2" /></mesh>
          {[0.2, 0.08, -0.04, -0.16].map((y) => <mesh key={y} position={[side * 0.28, y, 0.04]}><boxGeometry args={[0.38, 0.018, 0.005]} /><Fur color={c.border} /></mesh>)}
        </group>
      ))}
      <group ref={page} position={[0, 0, 0.05]}><mesh position={[0.26, 0, 0]}><boxGeometry args={[0.5, 0.62, 0.006]} /><Fur color="#fdfaf2" /></mesh></group>
    </group>
  );
}

/** Seconds since this thing appeared. */
function useAge() {
  const age = useRef(0);
  useFrame((_, delta) => { age.current += Math.min(delta, 0.1); });
  return age;
}

function Hearts({ c }: { c: SceneColors }) {
  const group = useRef<THREE.Group>(null);
  const age = useAge();
  const geometry = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.1);
    s.bezierCurveTo(-0.2, 0.03, -0.1, 0.16, 0, 0.07);
    s.bezierCurveTo(0.1, 0.16, 0.2, 0.03, 0, -0.1);
    return new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 });
  }, []);
  useFrame(() => {
    group.current?.children.forEach((heart, i) => {
      const t = Math.max(0, age.current - i * 0.25);
      heart.position.set((i - 2) * 0.35 + Math.sin(t * 4 + i) * 0.08, 2 + t * 0.6, 0.35);
      heart.scale.setScalar(t === 0 ? 0.001 : Math.max(0.001, Math.min(1, t * 4) * (1.8 - t)));
    });
  });
  return <group ref={group}>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={geometry}><meshStandardMaterial color={c.danger} emissive={c.danger} emissiveIntensity={0.25} /></mesh>)}</group>;
}

function Cookie() {
  const ref = useRef<THREE.Group>(null);
  const age = useAge();
  useFrame(() => ref.current?.scale.setScalar(Math.max(0.001, 1 - age.current / 2.3)));
  return (
    <group ref={ref} position={[0, 0.72, 1.3]} rotation={[0.9, 0, 0]}>
      <mesh><cylinderGeometry args={[0.2, 0.2, 0.07, 24]} /><Fur color="#c98d4b" /></mesh>
      {[[0.07, 0.06], [-0.08, 0.02], [0.02, -0.09]].map(([x, z]) => <Blob key={x} at={[x, 0.035, z]} size={[0.035, 0.03, 0.035]} color="#4a2f20" detail={10} />)}
    </group>
  );
}

function Ball({ c }: { c: SceneColors }) {
  const ref = useRef<THREE.Mesh>(null);
  const age = useAge();
  useFrame(() => {
    const t = age.current % 1.4; // matches one swing of the "play" pose
    const away = t < 0.45 ? 1 - t / 0.45 : (t - 0.45) / 0.95; // flies in, then back out
    ref.current?.position.set(0.55 + away * 1.7, 1.15 + Math.sin(away * Math.PI) * 0.8 - away * 0.4, 0.75);
    if (ref.current) ref.current.rotation.z = -age.current * 7;
  });
  return <mesh ref={ref}><icosahedronGeometry args={[0.19, 2]} /><meshStandardMaterial color={c.field2} roughness={0.4} flatShading /></mesh>;
}
