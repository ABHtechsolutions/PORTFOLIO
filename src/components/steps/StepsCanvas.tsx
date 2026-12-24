"use client";
/* eslint-disable react-hooks/immutability -- the camera, the light and the pose are mutable values moved by the scroll driver on purpose */
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { SoftCharacter } from "@/components/characters/SoftCharacter";
import { getCharacter } from "@/components/characters/config";
import { restOf } from "@/components/characters/motion";
import type { Look, Quality } from "@/components/characters/rig";
import { STRIDE } from "@/components/people/gait";
import type { AudienceId } from "@/data/audiences";
import { STEPS } from "@/data/steps";
import { makeScene, makeTile, type Prop } from "./props";
import { clamp, ease, type View } from "./timeline";
import { GL, sharp } from "@/components/characters/Studio";
import { warmUp } from "@/lib/warmUp";

/** One picture: `view` from the timeline, and everything that only depends on time. `pop` is how long ago the tiles appeared. */
export type Shot = { view: View; t: number; dt: number; pop: number; tilt: { x: number; y: number }; accent: string; pin: boolean };
export type Painter = { draw: (s: Shot) => void; slower: () => void };
type Props = { stage: React.RefObject<HTMLElement | null>; dark: readonly string[]; low: boolean; who: AudienceId | null; onReady: (p: Painter) => void };
const FOV = 12, TAN = Math.tan((FOV * Math.PI) / 360), TAU = Math.PI * 2, back = (v: number) => { const t = v - 1; return v <= 0 ? 0 : 1 + 2.5 * t * t * t + 1.5 * t * t; }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** How each tile leans, so no two look the same. */
const LEAN: [number, number, number][] = [[0.18, 0.42, 0.14], [-0.2, 0.42, -0.12], [0.2, -0.42, -0.13], [-0.18, -0.42, 0.12]];

/** One canvas for the whole section. One unit is one CSS pixel, so every object sits exactly on its place in the page. */
function Scene({ stage, dark, low, who, onReady }: Props) {
  const { camera, scene, gl, advance, setDpr } = useThree(), size = useThree((s) => s.size), sun = useRef<THREE.DirectionalLight>(null), man = useRef<THREE.Group>(null), ready = useRef(onReady);
  const [set, setSet] = useState<{ tiles: Prop[]; cards: Prop[] } | null>(null), config = who ? getCharacter(who) : null, pose = useMemo(() => (config ? { ...restOf(config), prop: 0 } : null), [config]), look = useRef<Look>({ x: 0, y: 0 }), q = useMemo<Quality>(() => ({ seg: low ? 28 : 40, low: true }), [low]);
  const move = useRef({ x: NaN, v: 0, point: 0, cheer: 0, turn: 0 });
  useEffect(() => { ready.current = onReady; });
  // the eight objects are built one after another, so the page never stops for them
  useEffect(() => {
    let on = true, timer = 0; const f = low ? 0.55 : 1, all: Prop[] = [], jobs = [...STEPS.map((s) => () => makeTile(s.tile, f)), ...STEPS.map((s) => () => makeScene(s.id, f))];
    const next = () => { const job = jobs[all.length]; if (job) { const p = job(); all.push(p); scene.add(p.root); timer = window.setTimeout(next, 16); return; } void warmUp(gl, scene, camera).then(() => { if (on) setSet({ tiles: all.slice(0, 4), cards: all.slice(4) }); }); };
    timer = window.setTimeout(next, 0); return () => { on = false; clearTimeout(timer); all.forEach((p) => { p.root.removeFromParent(); p.dispose(); }); };
  }, [scene, camera, gl, low]);
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera, d = size.height / 2 / TAN; cam.fov = FOV; cam.near = d * 0.5; cam.far = d * 1.5; cam.position.set(0, 0, d); cam.updateProjectionMatrix(); if (size.height > 1600) setDpr(Math.min(1.5, devicePixelRatio, 4090 / size.height)); // a long phone page keeps within what every graphics chip can hold
    const l = sun.current; if (!l) return; const c = l.shadow.camera as THREE.OrthographicCamera; l.position.set(-size.width * 0.12, size.height * 0.25, 900); c.left = -size.width / 2; c.right = size.width / 2; c.top = size.height / 2 + 300; c.bottom = -size.height / 2 - 300; c.near = 10; c.far = 3000; c.updateProjectionMatrix();
  }, [camera, size, setDpr]);
  useEffect(() => {
    if (!set) return; const into = new THREE.Color(), acc = new THREE.Color(), bases = dark.map((x) => new THREE.Color(x)), white = new THREE.Color("#FFFFFF"), W = size.width, H = size.height;
    const draw = ({ view: v, t, dt, pop, tilt, accent, pin }: Shot) => {
      const el = stage.current; if (!el) return; const o = el.getBoundingClientRect(), vh = innerHeight; acc.set(accent);
      const at = (name: string) => { const r = el.querySelector(`[data-slot="${name}"]`)!.getBoundingClientRect(); return { x: r.left + r.width / 2 - o.left - W / 2, y: H / 2 - (r.top + r.height / 2 - o.top), w: r.width, h: r.height, near: r.bottom > -250 && r.top < vh + 250 }; };
      STEPS.forEach((s, i) => {
        const a = at(s.tile), b = at(s.id), tile = set.tiles[i], card = set.cards[i], fly = v.fly[i], e = ease(fly, 0, 0.86), gone = ease(fly, 0.8, 1), born = back(clamp((fly - 0.8) / 0.2)), size1 = Math.min(a.w, a.h) / 2.2, size2 = Math.min(b.w, b.h) / 2.75, drop = !pin && i > 0, up = back(clamp((pop - i * 0.13) / 0.7));
        // the tile: floats, leans towards the pointer, then flies into its card and becomes the scene
        const r = tile.root, idle = 1 - e, home = drop && fly > 0 ? { x: b.x + (i % 2 ? 46 : -46), y: b.y + 170 } : a, scale = drop ? (fly > 0 ? size2 * (0.45 + 0.4 * e) : size1 * (1 - v.away)) : mix(size1, size2 * 0.8, e);
        r.visible = gone < 1 && up > 0 && (a.near || b.near); if (r.visible) { r.position.set(mix(home.x, b.x, e) + Math.sin(e * Math.PI) * (i < 2 ? -30 : 30) * (drop ? 0 : 1), mix(home.y, b.y, e) + Math.sin(t * 1.1 + i * 1.7) * 9 * idle, 120 * Math.sin(e * Math.PI)); const lean = LEAN[i]; r.rotation.set(lean[0] * idle - tilt.y * 0.22 * idle + Math.sin(t * 0.8 + i) * 0.04, lean[1] * idle + tilt.x * 0.3 * idle + e * TAU * (i % 2 ? -1 : 1), lean[2] * idle + Math.sin(t * 0.9 + i * 2) * 0.03); r.scale.setScalar(Math.max(0.001, scale * up * (1 - gone))); tile.light(1, white); if (tile.shade) (tile.shade.material as THREE.MeshBasicMaterial).opacity = 0.34 * idle * (1 - v.night); }
        const c = card.root; c.visible = born > 0.01 && b.near; if (c.visible) { c.position.set(b.x, b.y, 0); c.scale.setScalar(Math.max(0.001, size2 * born)); const f = v.focus[i]; card.play(v.play[i], t); into.copy(bases[i]).lerp(acc, f); card.light(0.5 + 0.5 * f, into); }
      });
      // the guide: walks along the line, points up at the active card, jumps for joy at the end
      const g = man.current, p = pose, k = move.current; if (g && p) {
        const line = el.querySelector(pin ? ".steps-line" : "[data-guide-spot]")!.getBoundingClientRect(), tall = pin ? 132 : 150, u = tall / 2.2, stop = (n: number) => (n < 0 ? mix(-u, line.left - o.left + line.width * 0.125, n + 1) : line.left - o.left + line.width * (0.125 + n * 0.25)), want = pin ? stop(v.walk) : line.left - o.left + line.width / 2;
        if (Number.isNaN(k.x) || Math.abs(want - k.x) > W) k.x = want; const far = want - k.x, top = u * 4.4, aim = clamp(far * 7, -top, top); k.v += (aim - k.v) * (1 - Math.exp(-dt * 14)); const dx = Math.abs(far) < 0.4 && Math.abs(k.v) < 4 ? far : k.v * dt; k.x += dx; const pace = Math.abs(k.v) / u, going = clamp(pace / 0.55), soft = 1 - Math.exp(-dt * 9), joy = v.all > 0.4 || (pin && v.walk > 2.9 && v.play[3] > 0.6) ? 1 : 0;
        k.turn += ((going > 0.25 ? Math.sign(k.v) * 1.3 : 0) - k.turn) * soft; k.point += ((going < 0.2 && !joy && v.walk > -0.05 && pin ? 1 : 0) - k.point) * soft; k.cheer += ((joy && going < 0.4 ? 1 : 0) - k.cheer) * soft;
        const wave = Math.sin(t * 9), left = Math.max(k.point, k.cheer), R = restOf(config!); p.walk = going; p.turn = k.turn; p.stride += (Math.abs(dx) / u / Math.max(1, pace / 2.4)) * (TAU / STRIDE); p.smile = 0.4 + 0.6 * k.cheer; p.headX = -0.3 * k.point - 0.1 * k.cheer; p.headZ = 0.05 * wave * k.cheer;
        p.armLx = mix(R.armLx, -0.25, left); p.armLz = mix(R.armLz, 2.55 + 0.16 * wave * k.cheer, left); p.elbLx = mix(R.elbLx, -0.12, left); p.armRx = mix(R.armRx, -0.25, k.cheer); p.armRz = mix(R.armRz, -2.55 + 0.16 * wave * k.cheer, k.cheer); p.elbRx = mix(R.elbRx, -0.12, k.cheer);
        const hop = Math.abs(Math.sin(t * 4.6)); p.jump = hop * 0.2 * k.cheer; p.squash = (1 - hop) * 0.05 * k.cheer; look.current = { x: 0, y: 0.2 + 0.7 * k.point }; g.position.set(k.x - W / 2, H / 2 - (line.top - o.top) - (pin ? 0 : line.height) + 1, 60); g.scale.setScalar(u); g.visible = line.bottom > -200 && line.top < vh + 200 && (!pin || v.night > 0.02);
      }
      advance(t);
    };
    let ratio = 0; const painter = { draw, slower: () => { ratio = (ratio || gl.getPixelRatio()) * 0.82; setDpr(Math.max(0.8, ratio)); } }; ready.current(painter);
  }, [set, stage, dark, size, advance, gl, setDpr, pose, config]);
  return (
    <>
      <directionalLight ref={sun} intensity={2.3} color="#FFF8EE" castShadow={!low} shadow-mapSize={[1024, 1024]} shadow-radius={5} shadow-bias={-0.0006} shadow-normalBias={1.2} shadow-intensity={0.55} />
      <group ref={man} visible={false}>{config && pose && <SoftCharacter key={config.id} config={config} pose={pose} q={q} look={look} still={false} fine={low ? 0.34 : 0.46} onReady={() => {}} />}</group>
    </>
  );
}

/** Nothing draws by itself here: the section asks for a picture when it is on screen. */
export default function StepsCanvas(p: Props) {
  return (
    <Canvas shadows={p.low ? false : "percentage"} frameloop="never" dpr={sharp()} gl={GL} resize={{ scroll: false }} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <hemisphereLight args={["#FFFFFF", "#D8CFC4", 1.15]} />
      <Environment resolution={128} frames={1} environmentIntensity={0.6}>
        <color attach="background" args={["#BFB9B2"]} />
        <Lightformer form="rect" intensity={4} position={[-3, 4, 3]} scale={[4, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.8} position={[4, 1, 2]} scale={[2, 5, 1]} target={[0, 0, 0]} color="#DCE8FF" />
      </Environment>
      <Scene {...p} />
    </Canvas>
  );
}
