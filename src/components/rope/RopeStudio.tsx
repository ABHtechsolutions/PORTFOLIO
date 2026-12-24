"use client";
import { useCallback, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter, type CharacterConfig } from "@/components/characters/config";
import { REST, type Look, type Pose } from "@/components/characters/rig";
import { SoftCharacter } from "@/components/characters/SoftCharacter";
import { GL, Studio } from "@/components/characters/Studio";
import { cutOf } from "@/components/people/heights";
import type { Person } from "@/components/people/person";
import { lay, type Body, type Foot, type Hand } from "@/components/people/pose";
import type { AudienceId } from "@/data/audiences";
import { CELL, FRAMES } from "./frames";

/** Only for scripts/rope.mjs: poses a character for the pictures in the menu. The menu itself shows the finished pictures. */
type V3 = [number, number, number];
const flip = (h: Hand): Hand => { const m = (v: V3): V3 => [-v[0], v[1], v[2]]; return { to: m(h.to), dir: m(h.dir), palm: m(h.palm), pole: m(h.pole) }; };
const out = (up: number, z = 0): Hand => ({ to: [0.585, 1.36 + up, z], dir: [1, up * 1.4 + 0.12, 0.05], palm: [0, -1, 0.15], pole: [0.1, -1, -0.5] });
const DOWN: Hand = { to: [0.27, 0.9, 0.05], dir: [0.1, -1, 0.12], palm: [-1, 0, 0.1], pole: [0.5, 0, -1] }, FRONT: V3 = [0, 0, 1];
/** One foot during a walk on the rope: on the line it goes back, then it swings forward over it. */
const step = (p: number, x: number): Foot => { const q = ((p % 1) + 1) % 1; if (q < 0.56) { const t = q / 0.56; return { to: [x, 0.108 + 0.05 * Math.max(0, t - 0.7), 0.24 - 0.48 * t], pitch: t < 0.15 ? -0.2 : Math.max(0, t - 0.6) * 1.4, pole: FRONT }; } const t = (q - 0.56) / 0.44; return { to: [x * (1 + 1.6 * Math.sin(t * Math.PI)), 0.108 + 0.17 * Math.sin(t * Math.PI), -0.24 + 0.48 * t], pitch: 0.5 * (1 - t) - 0.15 * t, pole: FRONT }; };

function poseOf(n: number): { turn: number; body: Body; smile: number } {
  const is = (k: keyof typeof FRAMES) => (FRAMES[k] as readonly number[]).indexOf(n), feet = { footL: { to: [0.07, 0.108, 0.02] as V3, yaw: 0.2, pole: FRONT }, footR: { to: [-0.07, 0.108, -0.02] as V3, yaw: -0.2, pole: FRONT } };
  if (is("walk") >= 0) { const p = is("walk") / 8, a = p * Math.PI * 2, s = Math.sin(a) * 0.07; return { turn: 0.82, smile: 0.5, body: { hips: [0, 0.872 + 0.014 * Math.cos(a * 2), 0], tip: [0.03, 0, s * 0.5], spine: [0.03, 0, -s * 0.4], chest: [0.02, 0.1 * Math.cos(a), -s * 0.5], head: [0, -0.25, 0], L: out(0.04 + s, 0.02), R: flip(out(0.04 - s, 0.02)), footL: step(p, 0.03), footR: step(p + 0.5, -0.03) } }; }
  if (is("wobble") >= 0) { const k = is("wobble") ? -1 : 1, up: V3 = [k * 0.2, 0.24, 0.1]; return { turn: 0.25, smile: 0.1, body: { hips: [-k * 0.03, 0.87, 0], tip: [0, 0, k * 0.1], spine: [0, 0, k * 0.09], chest: [0.04, 0, k * 0.08], head: [0.05, 0, -k * 0.22], L: out(k * 0.24), R: flip(out(-k * 0.24)), footL: k > 0 ? { to: [0.02, 0.108, 0], pole: FRONT } : { to: [-up[0], up[1], up[2]], pitch: 0.4, pole: [0.4, 0, 1] }, footR: k > 0 ? { to: [-up[0], up[1], up[2]], pitch: 0.4, pole: [-0.4, 0, 1] } : { to: [-0.02, 0.108, 0], pole: FRONT } } }; }
  if (is("wave") >= 0) { const k = is("wave") ? 1 : -1; return { turn: 0.5, smile: 1, body: { ...feet, hips: [0, 0.885, 0], tip: [0, 0, -0.03], chest: [-0.02, 0.05, -0.05], head: [-0.03, 0.05, -0.08], L: { to: [0.42 + k * 0.05, 1.7, 0.1], dir: [k * 0.42 + 0.1, 1, 0.05], palm: [0.15, 0, 1], pole: [1, -0.7, -0.2] }, R: flip(DOWN) } }; }
  if (is("sit") >= 0) { const k = is("sit") - 1, hand: Hand = { to: [0.26, 0.09, -0.02], dir: [0.25, -1, 0.25], palm: [0, -0.4, -1], pole: [0.6, 0.1, -1] }, leg = (x: number, z: number): Foot => ({ to: [x, -0.265 + 0.1 * Math.abs(z), 0.4 + z * 0.17], pitch: -0.3 * z + 0.25, pole: [0, 1, 0.8] }); return { turn: 0.42, smile: 0.7, body: { hips: [0, 0.13, 0], tip: [0.04, 0, 0], spine: [0.02, 0, 0], chest: [-0.02, 0, 0], head: [0.05, 0.1, 0.04], L: hand, R: flip(hand), footL: leg(0.09, k), footR: leg(-0.09, -k) } }; }
  if (is("climb") >= 0) { const k = is("climb") ? 0.05 : -0.05, grip = (y: number, x: number): Hand => ({ to: [x, y, 0.36], dir: [-Math.sign(x) * 0.9, 0.2, 0.35], palm: [-Math.sign(x) * 0.2, 0, 1], pole: [Math.sign(x) * 0.8, -1, 0] }); return { turn: 1.12, smile: 0.7, body: { hips: [0, 0.9, 0], tip: [-0.12, 0, 0], spine: [0.05, 0, 0], chest: [0.05, 0, 0], head: [0, -0.5, 0], L: grip(1.5 + k, 0.045), R: grip(1.3 - k, -0.045), footL: { to: [0.03, 0.3 - k, 0.33], pitch: 0.5, pole: [0.3, 0, 1] }, footR: { to: [-0.03, 0.18 + k, 0.33], pitch: 0.5, pole: [-0.3, 0, 1] } } }; }
  return { turn: 0.22, smile: 0.6, body: { ...feet, hips: [0, 0.888, 0], L: DOWN, R: flip(DOWN) } };
}
function Frame() {
  const size = useThree((s) => s.size); useFrame(({ camera }) => { const c = camera as THREE.OrthographicCamera, u = size.height / CELL.h; if (c.zoom !== u) { c.zoom = u; c.updateProjectionMatrix(); } c.position.set(0, CELL.h / 2 - CELL.low, 12); c.rotation.set(0, 0, 0); }); return null;
}
export default function RopeStudio({ id }: { id: AudienceId }) {
  const g = useRef<THREE.Group>(null), [config] = useState<CharacterConfig>(() => ({ ...getCharacter(id), rest: {} })), [pose] = useState<Pose>(() => ({ ...REST, prop: 0, smile: 0.6, near: 1, awake: 1 })), look = useRef<Look>({ x: 0, y: 0 }), [ready, setReady] = useState(false);
  const after = useCallback((p: Person) => {
    const o = g.current; if (!o) return; const { turn, body: b, smile } = poseOf(Number(document.documentElement.dataset.frame ?? 0)), t = cutOf(id) / 0.98, big = (v: V3): V3 => [v[0] * t, v[1] * t, v[2] * t], hand = (h: Hand): Hand => ({ ...h, to: big(h.to) }), foot = (f: Foot): Foot => ({ ...f, to: big(f.to) });
    o.rotation.y = turn; o.children[0]?.children[1]?.traverse((x) => { x.visible = false; }); p.mood(smile, 0, 0); lay(p, o, { ...b, hips: big(b.hips), L: hand(b.L), R: hand(b.R), footL: foot(b.footL), footR: foot(b.footR) });
  }, [id]);
  return (
    <div className="rope-studio" data-ready={ready} style={{ position: "fixed", left: 0, top: 0, width: 340, height: 600, zIndex: 99 }}>
      <Canvas orthographic dpr={2} camera={{ near: 0.1, far: 40, zoom: 100 }} gl={GL}><Frame /><Studio low front rim /><group ref={g}><SoftCharacter config={config} pose={pose} q={{ seg: 48, low: true }} look={look} still life="full" busy={() => true} fine={0.62} carrier={false} after={after} onReady={() => setReady(true)} /></group></Canvas>
    </div>
  );
}
