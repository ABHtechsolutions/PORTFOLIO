"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter, type CharacterConfig } from "@/components/characters/config";
import { useOnScreen } from "@/components/characters/Figure";
import { useMaterials } from "@/components/characters/materials";
import type { Look, Pose } from "@/components/characters/rig";
import { SoftCharacter } from "@/components/characters/SoftCharacter";
import { GL, Studio } from "@/components/characters/Studio";
import type { Person } from "@/components/people/person";
import { handMix, lay, type Body, type Hand } from "@/components/people/pose";
import { crownOf, cutOf } from "@/components/people/heights";
import { heroFine } from "@/lib/stage";
import type { AudienceId } from "@/data/audiences";

/** The box of the person is 1.15 wide and 1.12 high in their own world; `mid` is where the middle of the person is, from 0 to 1. */
export const BOX = { w: 1.15, h: 1.12, mid: 0.6 };
/** What the hero asks of the person, from 0 to 1: head down, holding out the marker, drawing at a place in the picture, being proud, and the page moving on. */
export type Act = { bow: number; out: number; draw: number; at: { x: number; y: number }; proud: number; away: number; /** the ink arriving in the tip */ pop: number };

type V3 = [number, number, number];
/** A hand and the direction in which the marker points out of it. */
type Hold = { hand: Hand; axis: V3 };
const LOW: Hold = { hand: { to: [-0.17, 1.17, 0.3], dir: [0.7, 0.45, 0.2], palm: [0.15, -0.1, -1], pole: [-0.8, -1, 0] }, axis: [-0.42, 0.9, 0.2] };
const NEAR: Hold = { hand: { to: [-0.35, 1.36, 0.24], dir: [0.12, 1, 0.12], palm: [0.15, -0.1, 1], pole: [-0.85, -1, -0.1] }, axis: [-0.72, 0.68, 0.2] };
const OUT: Hold = { hand: { to: [-0.37, 1.3, 0.42], dir: [-0.12, 0.85, 0.5], palm: [0.2, -0.45, 0.9], pole: [-0.9, -1, -0.1] }, axis: [-0.8, 0.5, 0.35] };
const DRAW: Hold = { hand: { to: [0, 0, 0.34], dir: [-0.2, 0.95, 0.3], palm: [0.25, -0.2, 0.95], pole: [-0.85, -1, -0.1] }, axis: [-0.82, 0.52, 0.3] };
const DOWN: Hold = { hand: { to: [-0.25, 0.94, 0.12], dir: [0.1, -1, 0.2], palm: [1, 0, 0.1], pole: [-0.6, 0, -1] }, axis: [-0.2, -0.7, 0.6] };
const IDLE: Hand = { to: [0.262, 0.9, 0.05], dir: [-0.06, -1, 0.14], palm: [-1, 0, 0.1], pole: [0.45, 0, -1] }, HIP: Hand = { to: [0.135, 1.04, -0.13], dir: [-0.8, -0.5, -0.1], palm: [0, 0.1, 1], pole: [1, 0.1, -0.25] };
const TIP = 0.235, mix3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], blend = (a: Hold, b: Hold, k: number): Hold => ({ hand: handMix(a.hand, b.hand, k), axis: mix3(a.axis, b.axis, k) });
const unit = (v: V3) => new THREE.Vector3(...v).normalize(), UP = new THREE.Vector3(0, 1, 0);
/** From the wrist to the middle of the marker. */
const inHand = (h: Hold) => unit(h.hand.dir).multiplyScalar(0.082).addScaledVector(unit(h.hand.palm), 0.024).addScaledVector(unit(h.axis), 0.045);
const span = (id: AudienceId) => ({ low: cutOf(id), high: crownOf(id) + 0.055 });

/** Waist to the top of the head always fill the picture, so everybody is equally large. */
function Frame({ id }: { id: AudienceId }) {
  const size = useThree((s) => s.size);
  useFrame(({ camera }) => { const c = camera as THREE.OrthographicCamera, { low, high } = span(id), u = size.height / (high - low), x = size.width / u * (0.5 - BOX.mid); if (c.zoom !== u) { c.zoom = u; c.updateProjectionMatrix(); } c.position.set(x, (low + high) / 2, 12); c.rotation.set(0, 0, 0); }); return null;
}
function Drawn({ tell }: { tell: () => void }) { const n = useRef(0); useFrame(() => { if (++n.current === 3) tell(); }); return null; }

/** The chosen character, waist up, with a marker. `tip` always holds where its tip is, as a share of the picture. */
export default function HeroMan({ id, pose, look, act, tip, low, still, onReady }: { id: AudienceId; pose: Pose; look: RefObject<Look>; act: Act; tip: RefObject<{ x: number; y: number }>; low: boolean; still: boolean; onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null), frame = useRef<THREE.Group>(null), held = useRef<THREE.Group>(null), nib = useRef<THREE.Group>(null), { on } = useOnScreen(box, "0px"), [config] = useState<CharacterConfig>(() => ({ ...getCharacter(id), rest: {} })), [ready, setReady] = useState(false), [seen, setSeen] = useState(false), tell = useRef(onReady);
  useEffect(() => { tell.current = onReady; });
  const after = useCallback((p: Person, t: number) => {
    const g = frame.current, h = held.current; if (!g || !h) return; const s = act.bow, tall = cutOf(id) / 0.98, rise = Math.sin(t * 1.25) * 0.006 - s * 0.03, { low: a, high: b } = span(id), wide = ((b - a) * BOX.w) / BOX.h;
    const pride = Math.max(0, Math.min(1, act.proud)); let hold = blend(blend(blend(NEAR, OUT, act.out), DOWN, pride), LOW, Math.max(0, Math.min(1, s))); const free = handMix(IDLE, HIP, pride); const place: V3 = [hold.hand.to[0] * tall, (hold.hand.to[1] + rise) * tall, hold.hand.to[2]];
    let to = place; if (act.draw > 0) { const x = (act.at.x - BOX.mid) * wide, y = b - act.at.y * (b - a), off = inHand(DRAW).addScaledVector(unit(DRAW.axis), TIP); hold = blend(hold, DRAW, act.draw); to = mix3(place, [Math.max(x - off.x, -0.56 * tall), Math.min(y - off.y, 1.62 * tall), DRAW.hand.to[2]], act.draw); }
    const body: Body = { hips: [0, 0.9 * tall, 0], tip: [0, 0, 0], spine: [0.03 + 0.05 * s - 0.03 * pride, 0.04 * act.draw, 0.02 * act.draw], chest: [0.02 + 0.1 * s - 0.07 * pride, 0.05 * act.draw - 0.03, 0.03 * act.draw], head: [0.42 * s + 0.16 * act.away - 0.02 - 0.05 * pride, 0, 0.045 * (1 - s) - 0.05 * pride],
      R: { ...hold.hand, to }, L: { ...free, to: [free.to[0] * tall, free.to[1] * tall, free.to[2]] }, footL: { to: [0.08, 0.108, 0], pole: [0, 0, 1] }, footR: { to: [-0.08, 0.108, 0], pole: [0, 0, 1] } };
    p.bone.neck.rotation.x += 0.22 * s; lay(p, g, body);
    // the marker sits in the hand where the hand really is, even when the arm is too short to get all the way
    p.bone.handR.updateWorldMatrix(true, false); WRIST.setFromMatrixPosition(p.bone.handR.matrixWorld); const axis = unit(hold.axis); h.position.copy(WRIST).add(inHand(hold)); h.quaternion.setFromUnitVectors(UP, axis); nib.current?.scale.setScalar(1 + act.pop * 0.9); const e = h.position.clone().addScaledVector(axis, TIP); Object.assign(tip.current, { x: BOX.mid + e.x / wide, y: (b - e.y) / (b - a) });
  }, [act, id, tip]);
  return (
    <div ref={box} aria-hidden className="absolute inset-0" style={{ opacity: seen ? 1 : 0 }} data-drawn={seen}>
      <Canvas orthographic shadows={low ? false : "percentage"} frameloop={on ? "always" : "never"} dpr={[1, low ? 1.5 : 2]} camera={{ near: 0.1, far: 40, zoom: 100, position: [0, 1.5, 12] }} gl={GL} style={{ pointerEvents: "none" }}>
        <Frame id={id} />{ready && <Drawn tell={() => { setSeen(true); tell.current(); }} />}<Studio low={low} front rim />
        <group ref={frame}><SoftCharacter config={config} pose={pose} q={{ seg: 48, low: true }} look={look} still={still} life="full" busy={() => true} fine={heroFine(low)} carrier={false} after={after} onReady={() => setReady(true)} /></group>
        <group ref={held}>{ready && <Marker config={config} nib={nib} />}</group>
      </Canvas>
    </div>
  );
}
const WRIST = new THREE.Vector3();
/** A thick felt marker in the visitor's colour, pointing up. */
function Marker({ config, nib }: { config: CharacterConfig; nib: RefObject<THREE.Group | null> }) {
  const m = useMaterials(config), g = useRef<THREE.Group>(null);
  useLayoutEffect(() => { g.current?.traverse((o) => { o.frustumCulled = false; }); }, []);
  return (
    <group ref={g}>
      <mesh material={m.dark} position={[0, -0.03, 0]} castShadow><capsuleGeometry args={[0.027, 0.24, 10, 28]} /></mesh><mesh material={m.accent} position={[0, -0.075, 0]}><cylinderGeometry args={[0.0282, 0.0282, 0.13, 32]} /></mesh>
      <mesh material={m.dark} position={[0, 0.145, 0]} castShadow><cylinderGeometry args={[0.013, 0.026, 0.06, 28]} /></mesh>
      <group ref={nib} position={[0, 0.175, 0]}><mesh material={m.accent} position={[0, 0.025, 0]}><capsuleGeometry args={[0.012, 0.036, 8, 20]} /></mesh></group>
    </group>
  );
}
