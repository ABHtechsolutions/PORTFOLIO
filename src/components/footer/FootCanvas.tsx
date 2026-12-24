"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter } from "@/components/characters/config";
import { useMaterials } from "@/components/characters/materials";
import { restOf } from "@/components/characters/motion";
import { REST, type Look, type Pose } from "@/components/characters/rig";
import { Ground } from "@/components/characters/Screen";
import { SoftCharacter } from "@/components/characters/SoftCharacter";
import { GL, sharp, Studio } from "@/components/characters/Studio";
import { Prop } from "@/components/characters/Wardrobe";
import type { Person } from "@/components/people/person";
import { HeadTurn, handMix, lay } from "@/components/people/pose";
import type { AudienceId } from "@/data/audiences";
import { MIDDLE, NARROW, SLOTS, TALL, WIDE, type Slot, type SlotId } from "./friends";

/** What everybody is doing. `drop` lifts or pushes a person out of the picture before they arrive; `aim` is the button, seen from the shoulder. */
export type Mood = { drop: Record<SlotId, number>; lift: number; wave: SlotId | ""; button: boolean; up: boolean; aim: { x: number; y: number } };
type Props = { cast: AudienceId[]; mood: Mood; still: boolean; run: boolean; trio: boolean; onReady: () => void };
/** From the shoulder to the wrist, for this person. */
const arm = (p: Person) => (p.bone.foreR.position.length() + p.bone.handR.position.length()) * p.bone.chest.getWorldScale(new THREE.Vector3()).x;
const TILT = 0.1, SMILE: Partial<Pose> = { prop: 0, smile: 0.75, near: 1, awake: 1 };

function Friend({ s, who, mood, still, tell }: { s: Slot; who: AudienceId; mood: Mood; still: boolean; tell: () => void }) {
  const spot = useRef<THREE.Group>(null), [config] = useState(() => ({ ...getCharacter(who), rest: {} })), [pose] = useState<Pose>(() => ({ ...REST, ...restOf(config), ...SMILE })), look = useRef<Look>({ x: s.look[0], y: s.look[1] }), turn = useMemo(() => new HeadTurn(), []), now = useRef({ wave: 0, reach: 0, shoulder: new THREE.Vector3(-0.17, 1, 0) }), m = useMaterials(config);
  const before = useCallback((p: Person) => turn.before(p), [turn]);
  const after = useCallback((p: Person, t: number, dt: number) => {
    const g = spot.current; if (!g) return; const k = still ? 1 : 1 - Math.exp(-dt / 0.13), n = now.current, w = mood.wave === s.id, b = { ...s.body }, l = look.current; n.wave += ((w ? 1 : 0) - n.wave) * k; n.reach += ((mood.button ? 1 : 0) - n.reach) * k;
    // everybody looks at the button, up at the way back to the top, or at the visitor
    const ax = Math.max(-1, Math.min(1, (mood.aim.x - s.x) * 0.5 - s.turn * 0.7)), x = mood.up ? 0 : mood.button ? ax : w ? -s.turn * 0.8 : s.look[0], y = mood.up || mood.button ? 1 : w ? 0.1 : s.look[1]; l.x += (x - l.x) * k; l.y += (y - l.y) * k;
    if (s.id === "point") { // the arm points exactly at the button, and stretches closer when somebody is nearly there
      const sh = now.current.shoulder, dx = mood.aim.x - s.x - sh.x, dy = mood.aim.y - sh.y, d = Math.hypot(dx, dy) || 1, far = arm(p) * (0.965 + 0.03 * n.reach); b.hips = [0, 0.47 + 0.045 * n.reach, 0.02 * n.reach]; b.chest = [-0.05 - 0.05 * n.reach, 0, -0.1 + 0.03 * n.reach];
      b.R = handMix({ to: [-0.24, 0.58, 0.2], dir: [0.1, -0.6, 1], palm: [0, -1, 0], pole: [-1, 0, -0.4] }, { to: [sh.x + (dx / d) * far, sh.y + (dy / d) * far, sh.z + 0.12], dir: [dx / d, dy / d, 0.05], palm: [1, 0, 0.25], pole: [-1, -0.2, -0.2] }, mood.lift);
    }
    if (s.id === "rest" && !still) b.footL = { ...b.footL, to: [0.09, 0.66 + Math.sin(t * 4.4) * 0.014, 0.44], pitch: -0.75 + Math.max(0, Math.sin(t * 4.4)) * 0.28 }; // the foot in the air keeps time
    if (n.wave > 0.002) { const h = s.wave.hand, sway = Math.sin(t * 11) * n.wave; b[s.wave.side] = handMix(b[s.wave.side], { ...h, to: [h.to[0] + sway * 0.035, h.to[1], h.to[2]], dir: [h.dir[0] + sway * 0.3, h.dir[1], h.dir[2]] }, n.wave); }
    const v = mood.drop[s.id], side = s.id === "chef" ? -1 : s.id === "rest" ? 1 : 0; g.position.set(s.x + side * Math.max(0, v) * 2.6, side ? 0 : Math.max(0, v) * 2.9, s.z); const sq = v < 0 ? v : 0; g.scale.set(1 - sq * 0.4, 1 + sq, 1); g.visible = v < 0.98;
    lay(p, g, b); if (s.id === "point") g.worldToLocal(p.bone.armR.getWorldPosition(n.shoulder)); turn.after(p, (s.head ?? 0) * (mood.up ? 0.3 : 1));
  }, [mood, s, still, turn]);
  return (
    <group ref={spot} position={[s.x, 0, s.z]} rotation={[0, s.turn, 0]}>
      <SoftCharacter config={config} pose={pose} q={{ seg: 24, low: true }} look={look} still={still} offset={s.x} fine={0.3} before={before} after={after} onReady={tell} />
      {s.id === "chef" && <group position={[0, 0.8, 0.5]} scale={0.62}><Prop kind="plate" m={m} /></group>}
      {s.id === "student" && <group position={[0, 0.44, 0.44]} rotation={[0.12, 0, 0]} scale={0.72}><Prop kind="laptop" m={m} /></group>}
    </group>
  );
}
/** Boxes to lean on, and one plant behind everybody. Its leaves move a little. */
function Things({ still }: { still: boolean }) {
  const m = useMaterials(getCharacter("shop-owner")), leaves = useRef<THREE.Group>(null), leaf = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.17, 0.28, 0.15, 0.66, 0, 1); s.bezierCurveTo(-0.15, 0.66, -0.17, 0.28, 0, 0); const g = new THREE.ShapeGeometry(s, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.abs(x) * 0.5 - y * y * 0.4); } g.computeVertexNormals(); return g; }, []), green = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3F7A52", roughness: 0.6, side: THREE.DoubleSide }), []);
  useEffect(() => () => { leaf.dispose(); green.dispose(); }, [leaf, green]);
  useFrame(({ clock }) => { if (still) return; leaves.current?.children.forEach((c, i) => { c.children[0].rotation.x = Math.sin(clock.elapsedTime * 0.8 + i * 1.7) * 0.035; }); });
  return (
    <>
      <group position={[-1.48, 0.27, 0.02]} scale={1.36}><Prop kind="parcel" m={m} /></group><group position={[-1.46, 0.69, 0.02]} rotation={[0, 0.16, 0]} scale={[1.12, 1.12, 1.12]}><Prop kind="parcel" m={m} /></group>
      <group position={[-0.36, 0, -0.5]}>
        <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.2, 0.15, 0.34, 32]} /><meshStandardMaterial color="#FFFFFF" roughness={0.6} /></mesh><mesh position={[0, 0.335, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.185, 28]} /><meshStandardMaterial color="#5A4636" roughness={1} /></mesh>
        <group ref={leaves} position={[0, 0.32, 0]}>{[[0.2, 1.2], [1.35, 1.1], [-1.4, 1.05], [2.2, 1], [-2.3, 0.95], [0.75, 0.85], [-0.7, 0.8]].map(([a, h], i) => <group key={i} rotation={[0, a, 0]}><group><mesh geometry={leaf} material={green} scale={[h, h, h]} /></group></group>)}</group>
        <Ground size={0.9} />
      </group>
      <group position={[-1.47, 0, 0.1]}><Ground size={1.25} /></group>
    </>
  );
}
function Frame({ trio }: { trio: boolean }) {
  const size = useThree((s) => s.size);
  useFrame(({ camera }) => { const c = camera as THREE.OrthographicCamera, u = size.width / (trio ? NARROW : WIDE); if (c.zoom !== u) { c.zoom = u; c.updateProjectionMatrix(); } const y = size.height / u / 2 - 0.1; c.position.set(trio ? MIDDLE : 0, y + Math.sin(TILT) * 12, Math.cos(TILT) * 12); c.rotation.set(-TILT, 0, 0); }); return null;
}
function Drawn({ tell }: { tell: () => void }) { const n = useRef(0); useFrame(() => { if (++n.current === 4) tell(); }); return null; }

/** Five of the site's own characters, sitting together like friends. */
export default function FootCanvas({ cast, mood, still, run, trio, onReady }: Props) {
  const list = SLOTS.map((s, i) => ({ s, who: cast[i] })).filter(({ s }) => !trio || ["shop", "point", "student"].includes(s.id)), [n, setN] = useState(0);
  return (
    <Canvas orthographic frameloop={run ? "always" : "never"} dpr={sharp()} camera={{ near: 0.1, far: 40, zoom: 100 }} gl={GL} style={{ pointerEvents: "none" }} data-tall={TALL}>
      <Frame trio={trio} /><Studio low /><Things still={still} />{list.map(({ s, who }) => <Friend key={`${s.id}${who}`} s={s} who={who} mood={mood} still={still} tell={() => setN((v) => v + 1)} />)}{n >= list.length && <Drawn tell={onReady} />}
    </Canvas>
  );
}
