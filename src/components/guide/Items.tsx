"use client";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@/components/characters/RoundedBox";
import * as THREE from "three";
import type { Signature } from "@/data/guide";
import { Screen } from "@/components/characters/Screen";
import { Gear } from "@/components/characters/Wardrobe";
import { lathe, tube } from "@/components/characters/rig";
import type { Block } from "@/components/characters/screens";
import type { CharacterConfig } from "@/components/characters/config";
import type { Stagecraft } from "./director";
import { useDispose } from "@/lib/useDispose";

type V3 = [number, number, number];
const paint = (color: string, gloss = false) => new THREE.MeshPhysicalMaterial({ color, roughness: gloss ? 0.24 : 0.65, clearcoat: gloss ? 1 : 0.2 });
const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function usePaints(accent: string, dark: string) {
  const m = useMemo(() => ({ accent: paint(accent, true), dark: paint(dark, true), white: paint("#FFFDF8"), cream: paint("#F6EBDC"), ink: paint("#2A2D35", true), gold: paint("#F2B33D", true), steel: paint("#C9CED6", true), wood: paint("#C99462"), board: paint("#2F4A3C"), glow: new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.2 }), flame: new THREE.MeshBasicMaterial({ color: "#FFB13D" }) }), [accent, dark]);
  useDispose(m);
  return m;
}
const Box = ({ p, b, m, r, round = 0.03 }: { p?: V3; b: V3; m: THREE.Material; r?: V3; round?: number }) => <RoundedBox args={b} radius={Math.min(round, Math.min(...b) / 2 - 0.0005)} smoothness={4} position={p} rotation={r} material={m} />;

/** Applies a function of the timeline values to a group on every frame. */
function Live({ craft, at, children }: { craft: Stagecraft; at: (g: THREE.Group, c: Stagecraft, t: number) => void; children: ReactNode }) {
  const g = useRef<THREE.Group>(null), f = useRef(at); useEffect(() => { f.current = at; });
  useFrame((s) => { if (g.current && craft.item > 0.01) f.current(g.current, craft, s.clock.elapsedTime); });
  return <group ref={g}>{children}</group>;
}
const size = (g: THREE.Group, s: number) => { g.visible = s > 0.01; g.scale.setScalar(Math.max(0.001, s)); };

/** The object each signature move works with. `a` and `b` are the two values its timeline animates. */
export function Item({ kind, craft, config, blocks, still }: { kind: Signature; craft: Stagecraft; config: CharacterConfig; blocks: { own: Block[]; project: Block[] }; still: boolean }) {
  const g = useRef<THREE.Group>(null), m = usePaints(config.accent, config.accentDark);
  const geo = useMemo(() => ({
    body: lathe([[0.001, 0.62], [0.09, 0.52], [0.17, 0.3], [0.18, 0.05], [0.13, -0.18], [0.001, -0.2]]), flame: lathe([[0.001, 0], [0.09, -0.04], [0.1, -0.12], [0.001, -0.42]]),
    skirt: lathe([[0.12, 0.72], [0.19, 0.6], [0.13, 0.42], [0.2, 0.25], [0.36, 0.02], [0.33, 0.0], [0.001, 0.02]]), form: lathe([[0.001, 0.92], [0.05, 0.9], [0.055, 0.8], [0.17, 0.72], [0.17, 0.58], [0.115, 0.42], [0.17, 0.28], [0.001, 0.26]]),
    chalk: tube([v(-0.24, 0.0), v(-0.05, 0.02), v(0.1, -0.02), v(0.26, 0.01)], 0.016, 30), roof: new THREE.CylinderGeometry(0.001, 0.5, 0.3, 4),
    spring: tube(Array.from({ length: 60 }, (_, i) => v(Math.cos(i * 0.62) * 0.07, (i / 59) * 0.42, Math.sin(i * 0.62) * 0.07)), 0.014, 160), star: (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.09 : 0.2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4 }); })(),
  }), []);
  useDispose(geo);
  useFrame(() => { if (!g.current) return; size(g.current, craft.item * craft.is); g.current.position.set(craft.ix, craft.iy, craft.iz); g.current.rotation.set(0, craft.ir, 0); });

  const part = () => {
    switch (kind) {
      case "serve-button": return <><Live craft={craft} at={(q, c) => { q.position.y = 0.05 + c.a * 0.16; size(q, 0.3 + 0.7 * c.a); }}><mesh rotation={[0, 0, Math.PI / 2]} material={m.accent}><capsuleGeometry args={[0.095, 0.3, 12, 28]} /></mesh><Box p={[0, 0, 0.09]} b={[0.22, 0.035, 0.03]} m={m.white} /></Live><Live craft={craft} at={(q, c, t) => { q.position.y = 0.32 + ((t * 0.5) % 0.4); size(q, c.a * (1 - ((t * 0.5) % 0.4) / 0.4)); }}>{[-0.12, 0, 0.12].map((x) => <mesh key={x} position={[x, Math.abs(x), 0]} material={m.white}><capsuleGeometry args={[0.014, 0.08, 6, 12]} /></mesh>)}</Live></>;
      case "portal-card": case "type-card": return <group position={[0, 0.85, 0]} scale={0.72}><Screen blocks={blocks.own} story={craft.story} still={still} low tilt={0} /></group>;
      case "snap-frame": return <><Live craft={craft} at={(q, c) => { q.position.set(0, 0.8, 0); size(q, c.a); q.rotation.z = (1 - c.a) * 0.5 - 0.05; }}><Box p={[0, -0.05, -0.04]} b={[1.12, 1.14, 0.05]} m={m.white} round={0.024} /><group scale={0.68} position={[0, 0.06, 0]}><Screen blocks={blocks.project} story={craft.story} still={still} low tilt={0} /></group><Box p={[0, -0.51, 0]} b={[0.4, 0.045, 0.02]} m={m.accent} /></Live></>;
      case "rocket-ride": return <><mesh geometry={geo.body} material={m.white} /><mesh position={[0, 0.27, 0.15]} material={m.accent}><sphereGeometry args={[0.075, 24, 18]} /></mesh>{[0, 1, 2].map((i) => <group key={i} rotation={[0, (i / 3) * Math.PI * 2 + 0.5, 0]}><Box p={[0.2, -0.08, 0]} b={[0.16, 0.26, 0.05]} m={m.accent} r={[0, 0, 0.35]} /></group>)}<Live craft={craft} at={(q, c, t) => { q.position.y = -0.18; q.visible = c.a > 0.02; q.scale.set(1.2, c.a * (1 + Math.sin(t * 40) * 0.16), 1.2); }}><mesh geometry={geo.flame} material={m.flame} /></Live></>;
      case "checkup": return <Live craft={craft} at={(q, c, t) => { q.position.y = 1; const beat = Math.max(0, Math.sin(t * 7)) ** 6; size(q, 1 + beat * 0.13 * c.a); }}>{[-1, 1].map((k) => <mesh key={k} position={[k * 0.105, 0.07, 0]} rotation={[0, 0, k * -0.72]} scale={[1, 1, 0.75]} material={m.accent}><capsuleGeometry args={[0.15, 0.19, 14, 30]} /></mesh>)}<Box p={[0, 0.08, 0.13]} b={[0.2, 0.06, 0.03]} m={m.white} /><Box p={[0, 0.08, 0.13]} b={[0.06, 0.2, 0.03]} m={m.white} /></Live>;
      case "chalk-line": return <><Box p={[0, 0.92, 0]} b={[0.94, 0.7, 0.07]} m={m.wood} /><Box p={[0, 0.92, 0.025]} b={[0.84, 0.6, 0.05]} m={m.board} /><Box p={[-0.05, 1.03, 0.056]} b={[0.42, 0.06, 0.02]} m={m.white} />{[-1, 1].map((k) => <Box key={k} p={[k * 0.3, 0.3, -0.05]} b={[0.06, 0.66, 0.05]} m={m.wood} r={[0, 0, k * 0.1]} />)}<Live craft={craft} at={(q, c) => { q.position.set(-0.26 * (1 - c.a), 0.86, 0.06); q.visible = c.a > 0.01; q.scale.set(Math.max(0.001, c.a), 1, 1); }}><mesh geometry={geo.chalk} material={m.gold} /></Live></>;
      case "trim-line": return <>{Array.from({ length: 9 }, (_, i) => <Live key={i} craft={craft} at={(q, c) => { const k = clamp(c.a * 9 - i + 0.4); q.position.set(-0.44 + i * 0.11, 0.95 + (1 - k) * Math.sin(i * 2.3) * 0.15, 0); size(q, 1 + (1 - k) * (0.25 + 0.4 * Math.abs(Math.sin(i * 4.1)))); }}><mesh material={i % 2 ? m.dark : m.accent}><sphereGeometry args={[0.062, 22, 16]} /></mesh></Live>)}</>;
      case "drape-colour": return <><mesh geometry={geo.form} material={m.cream} position={[0, 0.18, 0]} /><Box p={[0, 0.22, 0]} b={[0.045, 0.44, 0.045]} m={m.wood} /><mesh position={[0, 0.02, 0]} material={m.wood}><cylinderGeometry args={[0.19, 0.21, 0.04, 32]} /></mesh><Live craft={craft} at={(q, c) => { q.position.y = 0.18 + (1 - c.a) * 0.72; q.visible = c.a > 0.02; q.scale.set(1.06, Math.max(0.01, c.a), 1.06); }}><mesh geometry={geo.skirt} material={m.accent} /><mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gold}><torusGeometry args={[0.135, 0.024, 12, 36]} /></mesh></Live></>;
      case "unlock-card": return <><Box p={[0, 0.34, 0]} b={[0.72, 0.62, 0.5]} m={m.cream} /><mesh geometry={geo.roof} material={m.accent} position={[0, 0.79, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.18, 1.1, 0.95]} /><Box p={[0.19, 0.43, 0.25]} b={[0.17, 0.17, 0.03]} m={m.dark} /><Live craft={craft} at={(q, c, t) => { q.visible = c.b > 0.05; q.position.set(0.19, 0.43, 0.27); q.scale.setScalar(1 + Math.sin(t * 4) * 0.03); }}><Box b={[0.13, 0.13, 0.02]} m={m.gold} /></Live><Box p={[-0.14, 0.24, 0.235]} b={[0.22, 0.4, 0.035]} m={m.gold} /><Live craft={craft} at={(q, c) => { q.position.set(-0.25, 0.24, 0.26); q.rotation.y = -c.b * 1.9; }}><Box p={[0.11, 0, 0]} b={[0.22, 0.4, 0.04]} m={m.accent} /><mesh position={[0.18, 0, 0.03]} material={m.gold}><sphereGeometry args={[0.024, 16, 12]} /></mesh></Live></>;
      case "paper-plane": return <Live craft={craft} at={(q, _, t) => { q.position.y = 0.86; q.rotation.set(0.3, t * 0.9, 0); }}><mesh material={m.accent}><sphereGeometry args={[0.32, 40, 28]} /></mesh>{([[0.2, 0.18, 0.17, 0.15], [-0.18, 0.06, 0.23, 0.17], [0.03, -0.2, 0.22, 0.13], [-0.1, 0.16, -0.24, 0.18], [0.2, -0.1, -0.2, 0.15]] as const).map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} material={m.gold}><sphereGeometry args={[r, 22, 16]} /></mesh>)}<mesh rotation={[Math.PI / 2 - 0.4, 0, 0]} material={m.white}><torusGeometry args={[0.45, 0.018, 12, 60]} /></mesh></Live>;
      case "balloon-release": return <>{[0, 1, 2, 3].map((i) => <Live key={i} craft={craft} at={(q, c, t) => { q.position.set((i - 1.5) * 0.24 + Math.sin(t * 1.6 + i) * 0.03, 0.55 + c.a * (0.55 + (i % 2) * 0.22), -i * 0.04); size(q, 0.4 + c.a * 0.6); }}><mesh scale={[1, 1.2, 1]} material={[m.accent, m.gold, m.dark, m.white][i]}><sphereGeometry args={[0.13, 28, 22]} /></mesh><Box p={[0, -0.32, 0]} b={[0.01, 0.34, 0.01]} m={m.steel} round={0.004} /></Live>)}</>;
      case "gear-fit": return <><group position={[-0.24, 0.72, 0]}><Live craft={craft} at={(q, c) => { q.rotation.z = c.b * Math.PI * 2; }}><Gear R={0.26} m={m.accent} inner={m.steel} teeth={12} /></Live></group><Live craft={craft} at={(q, c) => { q.position.set(0.3 + (1 - c.a) * 0.3, 0.72 + (1 - c.a) * 0.4, 0); }}><Live craft={craft} at={(q, c) => { q.rotation.z = -c.b * Math.PI * 2 + Math.PI / 12; }}><Gear R={0.26} m={m.steel} inner={m.dark} teeth={12} /></Live></Live></>;
      case "resize-card": return <Live craft={craft} at={(q, c) => { q.position.set((1 - c.b) * -0.12, 0.62 + c.b * 0.28, 0); }}><Live craft={craft} at={(q, c) => { q.scale.set(0.55 + c.a * 0.45, 0.6 + c.a * 0.4, 1); }}><Box b={[0.92, 0.66, 0.06]} m={m.white} /><Box p={[-0.16, 0.06, 0.04]} b={[0.46, 0.38, 0.05]} m={m.accent} /><Box p={[0.26, 0.17, 0.04]} b={[0.24, 0.05, 0.03]} m={m.ink} /><Box p={[0.26, 0.07, 0.04]} b={[0.24, 0.035, 0.03]} m={m.steel} /><Box p={[-0.08, -0.23, 0.04]} b={[0.62, 0.045, 0.03]} m={m.gold} /></Live>{[-1, 1].flatMap((x) => [-1, 1].map((y) => <Live key={`${x}${y}`} craft={craft} at={(q, c) => { q.position.set(x * 0.47 * (0.55 + c.a * 0.45), y * 0.34 * (0.6 + c.a * 0.4), 0.05); }}><Box b={[0.09, 0.09, 0.05]} m={m.dark} round={0.012} /></Live>))}</Live>;
      case "link-screens": return <>{([[-0.42, 1.16], [0.42, 1.16], [0, 0.55]] as const).map(([x, y], i) => <group key={i} position={[x, y, 0]}><Box b={[0.4, 0.3, 0.05]} m={m.ink} /><Box p={[0, 0, 0.022]} b={[0.34, 0.24, 0.02]} m={m.white} round={0.009} /><Live craft={craft} at={(q, c) => { q.position.z = 0.045; size(q, clamp(c.a * 3 - i)); }}><Box b={[0.2, 0.09, 0.03]} m={m.accent} /></Live></group>)}{([[-0.42, 1.16, 0.42, 1.16], [0.42, 1.16, 0, 0.55], [0, 0.55, -0.42, 1.16]] as const).map(([x1, y1, x2, y2], i) => <group key={i} position={[x1, y1, -0.04]} rotation={[0, 0, Math.atan2(y2 - y1, x2 - x1)]}><Live craft={craft} at={(q, c) => { const k = clamp(c.a * 3 - i); q.visible = k > 0.01; q.scale.set(Math.max(0.001, k), 1, 1); }}><Box p={[Math.hypot(x2 - x1, y2 - y1) / 2, 0, 0]} b={[Math.hypot(x2 - x1, y2 - y1), 0.035, 0.035]} m={m.glow} round={0.016} /></Live></group>)}</>;
      case "raise-charts": return <><Box p={[0, 0.3, 0]} b={[1, 0.06, 0.26]} m={m.white} />{[0.3, 0.5, 0.42, 0.7, 0.92].map((h, i) => <Live key={i} craft={craft} at={(q, c) => { const k = clamp(c.a * 5 - i * 0.8); q.position.set(-0.38 + i * 0.19, 0.33, 0); q.scale.set(1, Math.max(0.02, k * h), 1); }}><Box p={[0, 0.5, 0]} b={[0.13, 1, 0.15]} m={i === 4 ? m.accent : i % 2 ? m.gold : m.dark} /></Live>)}</>;
      case "gift-surprise": return <Live craft={craft} at={(q, c, t) => { q.visible = c.a > 0.02; q.scale.set(1, Math.max(0.01, c.a), 1); q.rotation.z = Math.sin(t * 5) * 0.1 * c.a; }}><mesh geometry={geo.spring} material={m.steel} /><Live craft={craft} at={(q, _, t) => { q.position.y = 0.6; q.rotation.y = Math.sin(t * 2.4) * 0.5; }}><mesh geometry={geo.star} material={m.gold} /></Live></Live>;
      default: return null;
    }
  };
  return <group ref={g} visible={false}>{part()}</group>;
}
