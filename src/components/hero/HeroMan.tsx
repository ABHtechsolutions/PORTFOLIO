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
import { isTool, Prop, Tool } from "@/components/characters/Wardrobe";
import type { Person } from "@/components/people/person";
import { lay, type Body } from "@/components/people/pose";
import { crownOf, cutOf } from "@/components/people/heights";
import { heroFine } from "@/lib/stage";
import type { AudienceId } from "@/data/audiences";
import { GRIPS } from "./grips";
import { BOX } from "./line";

/** What the hero asks of the person, from 0 to 1: head down, waving the thing in their hand, and the page moving on. */
export type Act = { bow: number; wave: number; away: number };

/** Waist to the top of the head always fill the picture, so everybody is equally large. */
function Frame({ id }: { id: AudienceId }) {
  const size = useThree((s) => s.size);
  useFrame(({ camera }) => { const c = camera as THREE.OrthographicCamera, low = cutOf(id), high = crownOf(id) + 0.055, u = size.height / (high - low), x = size.width / u * (0.5 - BOX.mid); if (c.zoom !== u) { c.zoom = u; c.updateProjectionMatrix(); } c.position.set(x, (low + high) / 2, 12); c.rotation.set(0, 0, 0); }); return null;
}
function Drawn({ tell }: { tell: () => void }) { const n = useRef(0); useFrame(() => { if (++n.current === 3) tell(); }); return null; }

/** The chosen character, waist up, with their own thing held up beside their face. */
export default function HeroMan({ id, pose, look, act, low, still, onReady }: { id: AudienceId; pose: Pose; look: RefObject<Look>; act: Act; low: boolean; still: boolean; onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null), frame = useRef<THREE.Group>(null), held = useRef<THREE.Group>(null), { on } = useOnScreen(box, "0px"), [config] = useState<CharacterConfig>(() => ({ ...getCharacter(id), rest: {} })), [ready, setReady] = useState(false), [seen, setSeen] = useState(false), tell = useRef(onReady), grip = GRIPS[config.prop];
  useEffect(() => { tell.current = onReady; });
  const after = useCallback((p: Person, t: number) => {
    const g = frame.current, h = held.current; if (!g || !h) return; const s = act.bow, tall = cutOf(id) / 0.98, sway = Math.sin(t * 9) * act.wave, rise = Math.sin(t * 1.25) * 0.006 - s * 0.05, [x, y, z] = grip.hand.to, to: [number, number, number] = [x * tall + sway * 0.03, (y + rise + act.wave * 0.02) * tall, z];
    const [dx, dy, dz] = grip.hand.dir, body: Body = { hips: [0, 0.9 * tall, 0], tip: [0, 0, 0], spine: [0.03 + 0.05 * s, 0, 0], chest: [0.02 + 0.1 * s, -0.04, -0.015 + 0.02 * act.wave], head: [0.42 * s + 0.16 * act.away - 0.02, 0, -0.045 * (1 - s) + 0.05 * act.wave],
      L: { ...grip.hand, to, dir: [dx + sway * 0.25, dy, dz] }, R: { to: [-0.262 * tall, 0.9 * tall, 0.05], dir: [0.06, -1, 0.14], palm: [1, 0, 0.1], pole: [-0.45, 0, -1] }, footL: { to: [0.08, 0.108, 0], pole: [0, 0, 1] }, footR: { to: [-0.08, 0.108, 0], pole: [0, 0, 1] } };
    p.bone.neck.rotation.x += 0.22 * s; lay(p, g, body); h.position.set(to[0] + grip.at[0], to[1] + grip.at[1], to[2] + grip.at[2]); h.rotation.set(0, 0, -sway * 0.22);
  }, [act, id, grip]);
  return (
    <div ref={box} aria-hidden className="absolute inset-0" style={{ opacity: seen ? 1 : 0 }} data-drawn={seen}>
      <Canvas orthographic shadows={low ? false : "percentage"} frameloop={on ? "always" : "never"} dpr={[1, low ? 1.5 : 2]} camera={{ near: 0.1, far: 40, zoom: 100, position: [0, 1.5, 12] }} gl={GL} style={{ pointerEvents: "none" }}>
        <Frame id={id} />{ready && <Drawn tell={() => { setSeen(true); tell.current(); }} />}<Studio low={low} front rim />
        <group ref={frame}><SoftCharacter config={config} pose={pose} q={{ seg: 48, low: true }} look={look} still={still} life="full" busy={() => act.bow > 0.02 || act.wave > 0.05 || act.away > 0.05} fine={heroFine(low)} carrier={false} after={after} onReady={() => setReady(true)} /></group>
        <group ref={held}>{ready && <Held config={config} />}</group>
      </Canvas>
    </div>
  );
}
function Held({ config }: { config: CharacterConfig }) {
  const m = useMaterials(config), grip = GRIPS[config.prop], g = useRef<THREE.Group>(null);
  useLayoutEffect(() => { g.current?.traverse((o) => { o.frustumCulled = false; }); }, []);
  return <group ref={g} rotation={grip.turn ?? [0, 0, 0]} scale={grip.size}>{isTool(config.prop) ? <Tool kind={config.prop} m={m} /> : <Prop kind={config.prop} m={m} />}</group>;
}
