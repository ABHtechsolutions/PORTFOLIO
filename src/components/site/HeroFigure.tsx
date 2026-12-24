"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter, type CharacterConfig } from "@/components/characters/config";
import { useOnScreen } from "@/components/characters/Figure";
import { useMaterials } from "@/components/characters/materials";
import type { Look, Pose } from "@/components/characters/rig";
import { RoundedBox } from "@/components/characters/RoundedBox";
import { Ground } from "@/components/characters/Screen";
import { SoftCharacter } from "@/components/characters/SoftCharacter";
import { GL, sharp, Studio } from "@/components/characters/Studio";
import { isTool, Prop, Tool } from "@/components/characters/Wardrobe";
import type { Person } from "@/components/people/person";
import { handMix, lay, type Body, type Foot, type Hand } from "@/components/people/pose";
import { HEIGHTS } from "@/components/people/heights";
import { heroFine } from "@/lib/stage";
import type { AudienceId } from "@/data/audiences";

/** What the hero asks of the person at the desk, from 0 to 1. `aim` is the direction of the button on the screen, seen from the shoulder. */
export type Act = { sleep: number; wave: number; point: number; aim: { x: number; y: number }; light: number; down: number };
/** The desk, and the part of the world in the picture. globals.css gives the box the same shape. */
const DESK = { w: 1.4, h: 0.66, d: 0.74, z: 0.4 }, TILT = 0.13;
const mix = (a: number, b: number, k: number) => a + (b - a) * k, FEET: { footL: Foot; footR: Foot } = { footL: { to: [0.09, 0.108, 0.36], pole: [0, 1, 0.4] }, footR: { to: [-0.09, 0.108, 0.36], pole: [0, 1, 0.4] } };
const T = DESK.h + 0.035;
const REST: Record<"L" | "R", Hand> = { L: { to: [0.2, T, 0.4], dir: [-0.5, -0.04, 1], palm: [0, -1, 0], pole: [0.8, -0.5, -0.5] }, R: { to: [-0.2, T, 0.4], dir: [0.5, -0.04, 1], palm: [0, -1, 0], pole: [-0.8, -0.5, -0.5] } };
const NAP: Record<"L" | "R", Hand> = { L: { to: [-0.02, T, 0.56], dir: [-1, 0, 0.12], palm: [0, -1, 0], pole: [1, -0.1, 0.3] }, R: { to: [0.04, T, 0.44], dir: [1, 0, 0.3], palm: [0, -1, 0], pole: [-1, -0.1, 0.3] } };

/** Straight on and a little from above. The picture is always as wide as the desk needs, or as high as the person needs. */
function Frame({ id }: { id: AudienceId }) {
  const size = useThree((s) => s.size);
  useFrame(({ camera }) => {
    const c = camera as THREE.OrthographicCamera, top = HEIGHTS[id][0] - 0.44, waist = innerWidth < 900 ? 0.4 : -0.1, u = Math.min(size.height / (top + 0.06 - waist), size.width / 1.56), y = Math.max(-0.1, top + 0.06 - size.height / u) + size.height / u / 2; // the floor stays near the bottom edge; on a small screen the picture may end below the waist
    if (c.zoom !== u) { c.zoom = u; c.updateProjectionMatrix(); } c.position.set(0, y + Math.sin(TILT) * 12, Math.cos(TILT) * 12 + 0.3); c.rotation.set(-TILT, 0, 0);
  }); return null;
}
function Drawn({ tell }: { tell: () => void }) { const n = useRef(0); useFrame(() => { if (++n.current === 3) tell(); }); return null; }

/** Desk, laptop, mug and the one thing this person always has with them. */
function Desk({ config, act }: { config: CharacterConfig; act: Act }) {
  const m = useMaterials(config), [page] = useState(() => ({ dull: new THREE.Color("#C9C7C1"), lit: new THREE.Color(config.accent), mat: new THREE.MeshBasicMaterial({ color: "#C9C7C1", toneMapped: false }), ink: new THREE.MeshBasicMaterial({ color: "#B1AEA7", toneMapped: false }), white: new THREE.Color("#FFFFFF"), grey: new THREE.Color("#B1AEA7") }));
  const own = useRef<THREE.Group>(null);
  useLayoutEffect(() => { const g = own.current; if (!g) return; g.position.y = DESK.h; g.updateWorldMatrix(true, true); g.position.y += DESK.h - new THREE.Box3().setFromObject(g, true).min.y; }, [config]); // every thing stands on the desk, whatever its shape
  useEffect(() => () => { page.mat.dispose(); page.ink.dispose(); }, [page]);
  useFrame(() => { page.mat.color.copy(page.dull).lerp(page.lit, act.light); page.ink.color.copy(page.grey).lerp(page.white, act.light); });
  const size = config.prop === "balloons" ? 0.42 : config.prop === "suitcase" ? 0.5 : 0.46;
  return (
    <>
      <RoundedBox args={[DESK.w, 0.05, DESK.d]} radius={0.018} smoothness={4} position={[0, DESK.h - 0.025, DESK.z]}><meshStandardMaterial color="#FFFFFF" roughness={0.6} emissive="#FFFFFF" emissiveIntensity={0.16} /></RoundedBox>
      <RoundedBox args={[DESK.w - 0.08, DESK.h - 0.05, 0.03]} radius={0.01} smoothness={3} position={[0, (DESK.h - 0.05) / 2, DESK.z + DESK.d / 2 - 0.05]}><meshStandardMaterial color="#FFFFFF" roughness={0.75} emissive="#FFFFFF" emissiveIntensity={0.2} /></RoundedBox>
      <group position={[0, 0.002, DESK.z + 0.32]} scale={[1, 1, 0.42]}><Ground strength={0.5} /></group>
      {/* the laptop, turned so the page can be seen */}
      <group position={[0.47, DESK.h, 0.42]} rotation={[0, -0.42, 0]} scale={0.86}>
        <RoundedBox args={[0.46, 0.022, 0.31]} radius={0.01} smoothness={3} position={[0, 0.012, 0.0]} material={m.steel} />
        <group position={[0, 0.02, -0.15]} rotation={[-0.2, 0, 0]}>
          <RoundedBox args={[0.46, 0.31, 0.018]} radius={0.009} smoothness={3} position={[0, 0.155, 0]} material={m.dark} />
          <mesh position={[0, 0.157, 0.0098]} material={page.mat}><planeGeometry args={[0.432, 0.28]} /></mesh>
          {[[-0.13, 0.268, 0.09, 0.018], [0.15, 0.268, 0.07, 0.018], [-0.07, 0.205, 0.21, 0.03], [-0.1, 0.163, 0.15, 0.03], [-0.13, 0.1, 0.09, 0.034], [0.13, 0.13, 0.11, 0.13]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, 0.0105]} material={page.ink}><planeGeometry args={[w, h]} /></mesh>)}
        </group>
      </group>
      <group position={[0.17, DESK.h, 0.64]}><mesh position={[0, 0.05, 0]} material={m.accent}><cylinderGeometry args={[0.043, 0.038, 0.1, 28]} /></mesh><mesh position={[0, 0.099, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.dark}><circleGeometry args={[0.037, 24]} /></mesh><mesh position={[0.05, 0.052, 0]} material={m.accent}><torusGeometry args={[0.026, 0.008, 10, 22]} /></mesh></group>
      <group ref={own} position={[-0.5, DESK.h, 0.42]} rotation={[0, 0.25, 0]} scale={size}>{isTool(config.prop) ? <Tool kind={config.prop} m={m} /> : <Prop kind={config.prop} m={m} />}</group>
    </>
  );
}

/** The chosen character at a plain white desk: the same person as on the opening screen. The hero says what they do, and when. */
export default function HeroFigure({ id, pose, look, act, low, still, onReady }: { id: AudienceId; pose: Pose; look: RefObject<Look>; act: Act; low: boolean; /** Nobody blinks: for the ready-made pictures. */ still: boolean; onReady: () => void }) {
  const box = useRef<HTMLDivElement>(null), seat = useRef<THREE.Group>(null), { on } = useOnScreen(box, "0px"), [config] = useState<CharacterConfig>(() => ({ ...getCharacter(id), rest: {} })), [ready, setReady] = useState(false), [seen, setSeen] = useState(false), tell = useRef(onReady);
  useEffect(() => { tell.current = onReady; });
  const after = useCallback((p: Person, t: number) => {
    const g = seat.current; if (!g) return; const s = act.sleep, tall = HEIGHTS[id][1], hush = 1 + 0.02 * Math.sin(t * 1.4) * s;
    const L = handMix(handMix(REST.L, NAP.L, s), { to: [0.15 * tall + act.aim.x * 0.43, 0.93 * tall + Math.max(0.1, act.aim.y * 0.43), 0.24], dir: [act.aim.x, act.aim.y * 0.3, 0.12], palm: [0, -1, 0.3], pole: [0.2, -1, 0.1] }, act.point), sway = Math.sin(t * 10.5) * act.wave, R = handMix(handMix(REST.R, NAP.R, s), { to: [-0.4 + sway * 0.035, 1.2 * tall, 0.16], dir: [sway * 0.32 - 0.1, 1, 0.05], palm: [0, 0, 1], pole: [-0.7, -1, 0] }, act.wave);
    const body: Body = { hips: [0.06 * s, 0.5 - 0.07 * s, -0.04 * s], tip: [0.05 + 0.15 * s, 0, 0], spine: [0.05 + 0.4 * s * hush, 0, 0], chest: [0.04 + 0.38 * s * hush, 0, 0.03 * act.wave - 0.03 * act.point], head: [mix(-0.06, -0.92, s) + 0.24 * act.down, 0, mix(0, 1.3, s) + 0.07 * act.wave], L, R, ...FEET };
    p.bone.neck.rotation.x += 0.08 * act.down; lay(p, g, body);
  }, [act, id]);
  return (
    <div ref={box} aria-hidden className="absolute inset-0" style={{ opacity: seen ? 1 : 0 }} data-drawn={seen}>
      <Canvas orthographic frameloop={on ? "always" : "never"} dpr={sharp()} camera={{ near: 0.1, far: 40, zoom: 100 }} gl={GL} style={{ pointerEvents: "none" }}>
        <Frame id={id} />{ready && <Drawn tell={() => { setSeen(true); tell.current(); }} />}<Studio low front />
        <group ref={seat}><SoftCharacter config={config} pose={pose} q={{ seg: 48, low: true }} look={look} still={still} fine={heroFine(low)} carrier after={after} onReady={() => setReady(true)} /></group>
        <Desk config={config} act={act} />
      </Canvas>
    </div>
  );
}
