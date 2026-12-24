"use client";
import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type * as THREE from "three";
import gsap from "gsap";
import { getCharacter } from "@/components/characters/config";
import { REST, type Look, type Pose } from "@/components/characters/rig";
import { SoftCharacter } from "@/components/characters/SoftCharacter";
import { GL, sharp, Studio } from "@/components/characters/Studio";
import type { AudienceId } from "@/data/audiences";

/** The part of the world in the picture; globals.css gives the box the same shape, and the ready-made pictures show the same part. */
const LEFT = -0.45, WIDE = 1.4, LOW = -0.07, TALL = 2.4;
function Frame() {
  const size = useThree((s) => s.size); useFrame(({ camera }) => { const c = camera as THREE.OrthographicCamera, u = size.height / TALL; if (c.zoom !== u) { c.zoom = u; c.updateProjectionMatrix(); } c.position.set(LEFT + WIDE / 2, LOW + TALL / 2, 10); c.rotation.set(0, 0, 0); }); return null;
}
/** The arm on the right of the picture points along `angle` (0 = to the right, half a turn = up). */
const pointing = (angle: number): Partial<Pose> => ({ armLx: -0.22, armLz: Math.PI / 2 + 0.12 + Math.max(-0.6, Math.min(0.85, angle)), elbLx: -0.06, elbLz: 0, armLs: 1.12 });

/** The chosen character beside the menu: looks at the word in the light and points to it. */
export default function LightGuide({ id, angle, word, still, low, run, onReady }: { id: AudienceId; angle: number; word: number; still: boolean; low: boolean; run: boolean; onReady: () => void }) {
  const [config] = useState(() => ({ ...getCharacter(id), rest: {} })), [pose] = useState<Pose>(() => ({ ...REST, prop: 0, smile: 0.6, near: 1, awake: 1, ...pointing(0.6) })), look = useRef<Look>({ x: 0.6, y: 0.4 }), [ready, setReady] = useState(false);
  useEffect(() => {
    const d = still ? 0 : 0.36, a = gsap.to(pose, { ...pointing(angle), headZ: -0.05 - Math.cos(angle) * 0.04, smile: [0.9, 0.6, 0.75, 1, 0.6, 0.9][word] ?? 0.7, duration: d, ease: "back.out(1.5)" }), b = gsap.to(look.current, { x: Math.cos(angle) * 0.85, y: Math.sin(angle) * 0.9, duration: d, ease: "power2.out" }), c = still ? null : gsap.fromTo(pose, { brow: 1 }, { brow: 0.15, duration: 0.7, ease: "power2.out" });
    return () => { a.kill(); b.kill(); c?.kill(); };
  }, [angle, word, pose, still]);
  return (
    <Canvas orthographic frameloop={run ? "always" : "never"} dpr={sharp()} camera={{ near: 0.1, far: 40, zoom: 100 }} gl={GL} style={{ opacity: ready ? 1 : 0, transition: "opacity .2s" }}>
      <Frame /><Studio low front /><SoftCharacter config={config} pose={pose} q={{ seg: 48, low: true }} look={look} still={still} fine={low ? 0.42 : 0.62} onReady={() => { setReady(true); onReady(); }} />
    </Canvas>
  );
}
