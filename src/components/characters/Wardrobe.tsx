"use client";
/** The tools people hold. Every part is built in code and shares the person's materials. */
import { RoundedBox } from "./RoundedBox";
import * as THREE from "three";
import type { CharacterConfig } from "./config";
import { lathe, slab, tube } from "./rig";
import { useGeo, type Mats, type V3 } from "./materials";

type P = { p: V3; m: THREE.Material; r?: V3; s?: V3 };
const Ball = ({ p, m, r, s, size }: P & { size: number }) => <mesh material={m} position={p} rotation={r} scale={s} castShadow><sphereGeometry args={[size, 26, 20]} /></mesh>;
const Pill = ({ p, m, r, s, w, h }: P & { w: number; h: number }) => <mesh material={m} position={p} rotation={r} scale={s} castShadow><capsuleGeometry args={[w, h, 10, 22]} /></mesh>;
const Ring = ({ p, m, r, s, R, t, arc }: P & { R: number; t: number; arc?: number }) => <mesh material={m} position={p} rotation={r} scale={s} castShadow><torusGeometry args={[R, t, 16, 48, arc ?? Math.PI * 2]} /></mesh>;
const Box = ({ p, m, r, b, round = 0.02 }: P & { b: V3; round?: number }) => <RoundedBox args={b} radius={Math.min(round, Math.min(...b) / 2 - 0.0005)} smoothness={4} material={m} position={p} rotation={r} castShadow />;
const Drum = ({ p, m, r, R, h, R2 }: P & { R: number; R2?: number; h: number }) => <mesh material={m} position={p} rotation={r} castShadow><cylinderGeometry args={[R2 ?? R, R, h, 36]} /></mesh>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------- tools ----------
const TOOLS = ["clipboard", "book", "dumbbell", "scissors", "fabric", "key", "suitcase", "camera", "balloons", "gear", "keyboard", "pen", "tablet", "bars", "gift"] as const;
export type ToolKind = (typeof TOOLS)[number];
export const isTool = (k: string): k is ToolKind => (TOOLS as readonly string[]).includes(k);

/** A gear lying in the XY plane, used by the prop and the signature move. */
export function Gear({ R = 0.2, m, inner, teeth = 10 }: { R?: number; teeth?: number; m: THREE.Material; inner: THREE.Material }) {
  return <group><Drum p={[0, 0, 0]} m={m} r={[Math.PI / 2, 0, 0]} R={R} h={0.1} />{Array.from({ length: teeth }, (_, i) => { const a = (i / teeth) * Math.PI * 2; return <Box key={i} p={[Math.cos(a) * R, Math.sin(a) * R, 0]} m={m} r={[0, 0, a]} b={[R * 0.42, R * 0.34, 0.1]} round={0.02} />; })}<Drum p={[0, 0, 0.01]} m={inner} r={[Math.PI / 2, 0, 0]} R={R * 0.55} h={0.11} /><Drum p={[0, 0, 0.02]} m={m} r={[Math.PI / 2, 0, 0]} R={R * 0.22} h={0.12} /></group>;
}

export function Tool({ kind, m }: { kind: ToolKind; m: Mats }) {
  const g = useGeo(() => ({
    string: tube([V(0, 0, 0), V(0.02, 0.3, 0.02), V(0, 0.6, 0)], 0.006, 16), bow: tube([V(-0.05, 0, 0), V(-0.14, 0.12, 0), V(-0.2, 0.05, 0), V(0, 0, 0), V(0.2, 0.05, 0), V(0.14, 0.12, 0), V(0.05, 0, 0)], 0.022, 60, true),
    blade: slab(0.055, 0.3, 0.02, 0.025), tag: slab(0.2, 0.17, 0.04, 0.03), roof: new THREE.CylinderGeometry(0.001, 0.16, 0.11, 4),
  }), "tools");
  switch (kind) {
    case "clipboard": return <group rotation={[-0.2, 0, 0]} position={[0, 0.06, 0]}><Box p={[0, 0, 0]} m={m.accent} b={[0.4, 0.5, 0.035]} round={0.017} /><Box p={[0, -0.02, 0.022]} m={m.white} b={[0.34, 0.41, 0.012]} round={0.005} /><Box p={[0, 0.225, 0.035]} m={m.steel} b={[0.16, 0.06, 0.04]} />{[0.1, 0.03, -0.04].map((y, i) => <Box key={y} p={[-0.02 - i * 0.015, y, 0.032]} m={i ? m.steel : m.trim} b={[0.24 - i * 0.03, 0.022, 0.01]} round={0.004} />)}<Box p={[0.06, -0.13, 0.034]} m={m.accent} b={[0.1, 0.032, 0.012]} round={0.005} /><Box p={[0.06, -0.13, 0.034]} m={m.accent} b={[0.032, 0.1, 0.012]} round={0.005} /></group>;
    case "book": return <group rotation={[-0.35, 0, 0]} position={[0, 0.02, 0]}>{[-1, 1].map((k) => <group key={k} rotation={[0, k * -0.22, 0]} position={[k * 0.135, 0, 0]}><Box p={[0, 0, 0]} m={m.accent} b={[0.29, 0.36, 0.03]} round={0.014} /><Box p={[0, 0, 0.026]} m={m.white} b={[0.255, 0.32, 0.035]} round={0.012} />{[0.09, 0.03, -0.03, -0.09].map((y) => <Box key={y} p={[0, y, 0.046]} m={m.steel} b={[0.18, 0.016, 0.006]} round={0.0025} />)}</group>)}</group>;
    case "dumbbell": return <group><Drum p={[0, 0, 0]} m={m.steel} r={[0, 0, Math.PI / 2]} R={0.034} h={0.5} />{[-1, 1].flatMap((k) => [<Drum key={`a${k}`} p={[k * 0.2, 0, 0]} m={m.dark} r={[0, 0, Math.PI / 2]} R={0.145} h={0.075} />, <Drum key={`b${k}`} p={[k * 0.285, 0, 0]} m={m.accent} r={[0, 0, Math.PI / 2]} R={0.11} h={0.075} />])}</group>;
    case "scissors": return <group rotation={[0, 0, 0.15]} position={[0, 0.05, 0]} scale={1.15}>{[-1, 1].map((k) => <group key={k} rotation={[0, 0, k * 0.3]} position={[0, 0, k * 0.012]}><mesh geometry={g.blade} material={m.steel} position={[0, 0.15, 0]} castShadow /><Ring p={[0, -0.12, 0]} m={m.food} R={0.072} t={0.026} /></group>)}<Ball p={[0, 0, 0.03]} m={m.trim} size={0.026} /></group>;
    case "fabric": return <group rotation={[0, 0, 0.1]}><Drum p={[0, 0, 0]} m={m.cloth} r={[0, 0, Math.PI / 2]} R={0.12} h={0.52} /><Drum p={[0, 0, 0]} m={m.label} r={[0, 0, Math.PI / 2]} R={0.05} h={0.6} /><Box p={[-0.05, -0.17, 0.1]} m={m.cloth} r={[-0.12, 0, 0]} b={[0.4, 0.27, 0.02]} />{[-0.14, 0.0, 0.1].map((x, i) => <Ball key={i} p={[x, -0.13 - (i % 2) * 0.07, 0.118]} m={m.food} size={0.026} s={[1, 1, 0.4]} />)}</group>;
    case "key": return <group rotation={[0, 0, -0.5]} position={[0, 0.04, 0.02]}><Ring p={[-0.16, 0, 0]} m={m.food} R={0.095} t={0.034} /><Drum p={[0.07, 0, 0]} m={m.food} r={[0, 0, Math.PI / 2]} R={0.03} h={0.32} />{[0.13, 0.2].map((x) => <Box key={x} p={[x, -0.055, 0]} m={m.food} b={[0.04, 0.09, 0.045]} />)}<group position={[-0.27, -0.1, 0.02]} rotation={[0, 0, 0.5]}><mesh geometry={g.tag} material={m.accent} position={[0, -0.06, 0]} castShadow /><mesh geometry={g.roof} material={m.trim} position={[0, 0.07, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.05, 1, 0.3]} /></group></group>;
    case "suitcase": return <group position={[0, -0.01, 0]}><Box p={[0, 0, 0]} m={m.card} b={[0.5, 0.36, 0.19]} round={0.05} />{[-0.14, 0.14].map((x) => <Box key={x} p={[x, 0, 0]} m={m.trim} b={[0.05, 0.366, 0.196]} round={0.02} />)}<Ring p={[0, 0.19, 0]} m={m.trim} R={0.075} t={0.02} arc={Math.PI} /><Ball p={[0, 0.02, 0.097]} m={m.accent} size={0.06} s={[1, 1, 0.2]} /><Ball p={[-0.2, -0.1, 0.095]} m={m.food} size={0.04} s={[1, 1, 0.2]} /></group>;
    case "camera": return <group position={[0, 0.04, 0]}><Box p={[0, 0, 0]} m={m.dark} b={[0.46, 0.29, 0.17]} round={0.05} /><Box p={[0, 0.03, 0]} m={m.accent} b={[0.466, 0.11, 0.176]} round={0.03} /><Box p={[0, 0.165, 0]} m={m.dark} b={[0.17, 0.09, 0.13]} round={0.03} /><Drum p={[0, 0, 0.12]} m={m.steel} r={[Math.PI / 2, 0, 0]} R={0.115} h={0.1} /><Drum p={[0, 0, 0.16]} m={m.dark} r={[Math.PI / 2, 0, 0]} R={0.095} h={0.05} /><Ball p={[0, 0, 0.17]} m={m.eye} size={0.07} s={[1, 1, 0.35]} /><Ball p={[0.03, 0.035, 0.19]} m={m.shine} size={0.014} /><Drum p={[-0.16, 0.16, 0]} m={m.accent} R={0.032} h={0.04} /></group>;
    case "balloons": return <group position={[0.3, 0.03, -0.12]}>{([[0.3, 0.84, -0.2, "accent"], [0.52, 0.68, -0.25, "food"], [0.46, 1.02, -0.34, "screen"]] as const).map(([x, y, z, k], i) => <group key={i}><Ball p={[x, y, z]} m={k === "screen" ? m.trim : m[k]} size={0.135} s={[1, 1.18, 1]} /><mesh geometry={g.string} material={m.steel} rotation={[Math.atan2(z, y), 0, -Math.atan2(x, y)]} scale={[1, (Math.hypot(x, y, z) - 0.14) / 0.6, 1]} /></group>)}<Ball p={[0, 0, 0]} m={m.trim} size={0.03} /></group>;
    case "gear": return <group rotation={[0, 0.1, 0.1]}><Gear R={0.19} m={m.accent} inner={m.steel} /></group>;
    case "keyboard": return <group rotation={[0.75, 0, 0]}><Box p={[0, 0, 0]} m={m.dark} b={[0.58, 0.27, 0.05]} />{Array.from({ length: 21 }, (_, i) => <Box key={i} p={[-0.225 + (i % 7) * 0.075, 0.075 - Math.floor(i / 7) * 0.075, 0.034]} m={i === 8 || i === 20 ? m.accent : m.label} b={[0.058, 0.058, 0.028]} round={0.01} />)}</group>;
    case "pen": return <group rotation={[0, 0, -0.65]} position={[0, 0.06, 0.02]}><Pill p={[0, 0.05, 0]} m={m.accent} w={0.055} h={0.36} /><Drum p={[0, -0.19, 0]} m={m.white} R={0.05} R2={0.056} h={0.07} /><Drum p={[0, -0.265, 0]} m={m.dark} R={0.008} R2={0.05} h={0.09} /><Ball p={[0, 0.27, 0]} m={m.food} size={0.057} /></group>;
    case "tablet": return <group rotation={[-0.15, 0, 0]} position={[0, 0.05, 0]}><Box p={[0, 0, 0]} m={m.dark} b={[0.54, 0.38, 0.04]} /><Box p={[0, 0, 0.022]} m={m.white} b={[0.48, 0.32, 0.01]} round={0.004} />{([[-0.15, 0.07], [0.15, 0.07], [0, -0.08]] as const).map(([x, y], i) => <Ball key={i} p={[x, y, 0.035]} m={i === 2 ? m.trim : m.accent} size={0.045} s={[1, 1, 0.5]} />)}<Box p={[0, 0.07, 0.03]} m={m.steel} b={[0.22, 0.014, 0.01]} round={0.004} />{[-1, 1].map((k) => <Box key={k} p={[k * 0.075, -0.005, 0.03]} m={m.steel} r={[0, 0, k * 0.785]} b={[0.17, 0.014, 0.01]} round={0.004} />)}</group>;
    case "bars": return <group position={[0, -0.02, 0]}><Box p={[0, -0.12, 0]} m={m.white} b={[0.54, 0.05, 0.22]} />{[0.14, 0.24, 0.19, 0.36].map((h, i) => <Box key={i} p={[-0.18 + i * 0.12, -0.095 + h / 2, 0]} m={i === 3 ? m.accent : i % 2 ? m.food : m.trim} b={[0.09, h, 0.11]} round={0.025} />)}</group>;
    case "gift": return <group><Box p={[0, -0.03, 0]} m={m.accent} b={[0.42, 0.31, 0.34]} round={0.03} /><Box p={[0, 0.12, 0]} m={m.trim} b={[0.47, 0.09, 0.39]} round={0.03} /><Box p={[0, 0, 0]} m={m.food} b={[0.08, 0.34, 0.4]} /><mesh geometry={g.bow} material={m.food} position={[0, 0.17, 0]} castShadow /></group>;
  }
}

/** The things most people hold: a parcel, a plate, a laptop, a marker or a phone. */
export function Prop({ kind, m }: { kind: CharacterConfig["prop"]; m: Mats }) {
  const g = useGeo(() => ({
    plate: lathe([[0.001, 0], [0.17, 0], [0.2, 0.012], [0.33, 0.055], [0.335, 0.068], [0.31, 0.068], [0.2, 0.034], [0.001, 0.03]]),
    dome: lathe([[0.001, 0.005], [0.14, 0.01], [0.165, 0.03], [0.15, 0.1], [0.09, 0.155], [0.001, 0.17]]),
    deck: slab(0.54, 0.36, 0.034, 0.04), phone: slab(0.23, 0.42, 0.036, 0.045), glass: slab(0.2, 0.385, 0.012, 0.034), dot: slab(0.09, 0.09, 0.012, 0.045), bar: slab(0.13, 0.035, 0.01, 0.017), tile: slab(0.13, 0.1, 0.01, 0.02), touch: slab(0.44, 0.2, 0.01, 0.02),
  }), "props");
  if (kind === "parcel") return (
    <group>
      <RoundedBox args={[0.46, 0.33, 0.34]} radius={0.035} smoothness={5} material={m.card} castShadow />
      <RoundedBox args={[0.085, 0.336, 0.346]} radius={0.03} smoothness={5} material={m.accent} />
      <RoundedBox args={[0.13, 0.09, 0.012]} radius={0.0055} smoothness={3} material={m.label} position={[0.135, -0.07, 0.17]} />
    </group>
  );
  if (kind === "plate") return (
    <group position={[0, 0.015, 0]} rotation={[0.16, 0, 0]}>
      <mesh geometry={g.plate} material={m.white} castShadow />
      <mesh geometry={g.dome} material={m.food} position={[0, 0.03, 0]} />
      {[[-0.13, 0.07, 0.1, 0.055, "green"], [0.14, 0.07, 0.09, 0.05, "accent"], [0.17, 0.065, 0, 0.04, "accent"], [-0.17, 0.065, 0.01, 0.045, "green"], [0.0, 0.21, 0.0, 0.035, "green"]].map(([x, y, z, r, k], i) => <mesh key={i} material={m[k as "green" | "accent"]} position={[x as number, y as number, z as number]}><sphereGeometry args={[r as number, 20, 16]} /></mesh>)}
    </group>
  );
  if (kind === "marker") return (
    <group rotation={[0.1, 0, 0.42]}>
      <mesh material={m.accent} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.066, 0.34, 12, 28]} /></mesh>
      <mesh material={m.white} position={[0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.069, 0.08, 12, 28]} /></mesh>
      <mesh material={m.dark} position={[-0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.036, 0.07, 10, 20]} /></mesh>
    </group>
  );
  if (kind === "laptop") return (
    <group position={[0, -0.02, 0]}>
      <mesh geometry={g.deck} material={m.steel} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, -0.02]} castShadow />
      <mesh geometry={g.touch} material={m.dark} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.012, 0.0]} />
      {/* the lid opens towards the student, so we see its back */}
      <group position={[0, -0.02, 0.16]} rotation={[0.24, 0, 0]}><mesh geometry={g.deck} material={m.steel} position={[0, 0.18, 0]} castShadow /><mesh geometry={g.dot} material={m.accent} position={[0, 0.19, 0.018]} /></group>
    </group>
  );
  return (
    <group rotation={[-0.12, 0, 0]} position={[0, 0.06, 0]}>
      <mesh geometry={g.phone} material={m.dark} castShadow /><mesh geometry={g.glass} material={m.screen} position={[0, 0, 0.015]} />
      <mesh geometry={g.bar} material={m.accent} position={[0, 0.13, 0.024]} /><mesh geometry={g.tile} material={m.trim} position={[0, 0.03, 0.024]} /><mesh geometry={g.bar} material={m.accent} position={[0, -0.09, 0.024]} />
    </group>
  );
}
