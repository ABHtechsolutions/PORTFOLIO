"use client";
/* eslint-disable react-hooks/immutability -- keys, dial and screen are mutable three.js values moved by the render loop on purpose */
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBox } from "@/components/characters/RoundedBox";
import { GL, sharp, Studio } from "@/components/characters/Studio";
import { COLS, glyph, KEYS, LEAN, linesOf, ROWS, type Key, type Mode, type Plan } from "./keys";

/** What the page tells the device. `typed` is when the present text began, in seconds of the page clock. */
export type State = { key: number; hover: number; down: number; mode: Mode; turn: number; typed: number; tilt: { x: number; y: number }; still: boolean };
type Props = { plan: Plan; state: RefObject<State>; run: boolean; onReady: () => void };
const DOT = 5, W = (COLS * 6 + 3) * DOT, H = (ROWS * 9 + 3) * DOT, SPEED = 46;

function sticker(draw: (x: CanvasRenderingContext2D) => void, w = 128, h = 128) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const words = (text: string, color: string, size: number, w: number, h: number) => sticker((x) => { const font = getComputedStyle(document.documentElement).getPropertyValue("--font-wide").trim() || "sans-serif"; x.font = `900 ${size}px ${font}`; x.fillStyle = color; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, h / 2 + size * 0.05); }, w, h);
/** A flat body with round corners and a soft edge, its front at z = 0. */
function Slab({ w, h, r, d, bevel, color, rough = 0.5 }: { w: number; h: number; r: number; d: number; bevel: number; color: string; rough?: number }) {
  const g = useMemo(() => { const W = w / 2 - bevel, H = h / 2 - bevel, R = Math.max(0.01, r - bevel), s = new THREE.Shape(); s.moveTo(-W + R, -H); s.lineTo(W - R, -H); s.absarc(W - R, -H + R, R, -Math.PI / 2, 0, false); s.lineTo(W, H - R); s.absarc(W - R, H - R, R, 0, Math.PI / 2, false); s.lineTo(-W + R, H); s.absarc(-W + R, H - R, R, Math.PI / 2, Math.PI, false); s.lineTo(-W, -H + R); s.absarc(-W + R, -H + R, R, Math.PI, Math.PI * 1.5, false); const e = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 12 }); e.translate(0, 0, -d + bevel); return e; }, [w, h, r, d, bevel]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g}><meshStandardMaterial color={color} roughness={rough} /></mesh>;
}
/** Soft dark patch that lies under a part, as if light came from above. */
const shade = () => sticker((x) => { x.filter = "blur(12px)"; x.fillStyle = "#000000"; x.fillRect(26, 26, 76, 76); });
/** Dark letters on light keys, white ones on dark keys. */
const ink = (c: string) => { const n = parseInt(c.slice(1), 16), l = (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11; return l > 115 ? "#111111" : "#FFFFFF"; };
/** Icon and name of a key. */
const face = (k: Key, on: boolean) => sticker((x) => { x.fillStyle = x.strokeStyle = on ? ink(k.color) : "#55534E"; if (on) { x.save(); x.translate(80, 34); x.scale(4, 4); x.lineWidth = 2; x.lineCap = x.lineJoin = "round"; x.stroke(new Path2D(k.icon)); x.restore(); } x.font = `700 ${on ? 41 : 42}px ${getComputedStyle(document.body).fontFamily}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(k.label, 128, on ? 190 : 128); }, 256, 256);

/** The dot-matrix screen: letters appear one after the other, with a block that blinks behind the last one. */
function useScreen(state: RefObject<State>) {
  const s = useMemo(() => { const c = document.createElement("canvas"); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t, last: "" }; }, []);
  useEffect(() => () => s.t.dispose(), [s]);
  useFrame(() => {
    const v = state.current, now = performance.now() / 1000, lines = linesOf(KEYS[v.key] ?? null, v.mode), total = lines.reduce((n, l) => n + l.text.length, 0), n = v.still ? total : Math.min(total, Math.floor((now - v.typed) * SPEED)), blink = v.still ? 0 : Math.floor(now * 2) % 2, id = `${v.key}${v.mode}${n}${n < total ? 1 : blink}`; if (id === s.last) return; s.last = id;
    const x = s.c.getContext("2d")!; x.fillStyle = "#0C1410"; x.fillRect(0, 0, W, H); x.fillStyle = "#17241C"; for (let i = 0; i < W / DOT; i++) for (let j = 0; j < H / DOT; j++) x.fillRect(i * DOT + 0.8, j * DOT + 0.8, DOT - 1.6, DOT - 1.6);
    const dot = (i: number, j: number) => x.fillRect(i * DOT + 0.4, j * DOT + 0.4, DOT - 0.8, DOT - 0.8); let left = n;
    lines.forEach((l, r) => { x.fillStyle = l.dim ? "#5E8A6E" : "#C9FFD9"; [...l.text].slice(0, left).forEach((ch, k) => { const g = glyph(ch); if (g) g.forEach((b, i) => { for (let j = 0; j < 7; j++) if (b & (1 << j)) dot(2 + k * 6 + i, 2 + r * 9 + j); }); }); if (left > 0 && left <= l.text.length && (n < total || blink)) { const k = Math.min(left, COLS - 1); x.fillStyle = "#C9FFD9"; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) dot(2 + k * 6 + i, 2 + r * 9 + j); } left = Math.max(0, left - l.text.length); });
    s.t.needsUpdate = true;
  });
  return s.t;
}
function Button3({ i, plan, state }: { i: number; plan: Plan; state: RefObject<State> }) {
  const g = useRef<THREE.Group>(null), k = KEYS[i], b = plan.keys[i], v = useMemo(() => ({ on: face(k, true), off: face(k, false), cap: new THREE.MeshStandardMaterial({ color: "#C9C6BF", roughness: 0.42 }), grey: new THREE.Color("#C9C6BF"), full: new THREE.Color(k.color) }), [k]), on = useRef<THREE.MeshBasicMaterial>(null), off = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => () => { v.on.dispose(); v.off.dispose(); v.cap.dispose(); }, [v]);
  useFrame((_, raw) => { const s = state.current, o = g.current; if (!o) return; const e = s.still ? 1 : 1 - Math.exp(-Math.min(raw, 0.05) * 14), c = s.mode === "concept" ? 1 : 0; o.position.z += ((s.down === i ? -0.13 : s.key === i ? -0.08 : s.hover === i ? 0.03 : 0) - o.position.z) * e; v.cap.color.lerp(c ? v.full : v.grey, e * 0.7); if (on.current && off.current) { on.current.opacity += (c - on.current.opacity) * e; off.current.opacity += (1 - c - off.current.opacity) * e; } });
  return (
    <group position={[b.x, b.y, 0.36]}>
      <group position={[0, 0, -0.02]}><Slab w={b.w + 0.09} h={b.h + 0.09} r={0.14} d={0.05} bevel={0.01} color="#1B1A18" rough={0.9} /></group>
      <group ref={g}><RoundedBox args={[b.w, b.h, 0.34]} radius={0.1} smoothness={6} position={[0, 0, 0.02]} material={v.cap} />
        <mesh position={[0, 0, 0.192]}><planeGeometry args={[b.w * 0.9, b.h * 0.9]} /><meshBasicMaterial ref={on} map={v.on} transparent opacity={0} toneMapped={false} depthWrite={false} /></mesh><mesh position={[0, 0, 0.193]}><planeGeometry args={[b.w * 0.9, b.h * 0.9]} /><meshBasicMaterial ref={off} map={v.off} transparent toneMapped={false} depthWrite={false} /></mesh></group>
    </group>
  );
}
function Device({ plan, state, onReady }: Omit<Props, "run">) {
  const root = useRef<THREE.Group>(null), dial = useRef<THREE.Group>(null), mode = useRef<THREE.Group>(null), size = useThree((s) => s.size), n = useRef(0), dark = useMemo(() => shade(), []), screen = useScreen(state), { body: B, screen: S, dial: D, modes: M } = plan;
  const t = useMemo(() => ({ abh: words("ABH", "#111111", 74, 256, 256), left: words("TEMPLATE", "#FFFFFF", 40, 300, 120), right: words("CONCEPT", "#FFFFFF", 40, 300, 120), name: words("ABH TECH SOLUTIONS", "#8B877E", 30, 420, 60) }), []); useEffect(() => () => { Object.values(t).forEach((x) => x.dispose()); dark.dispose(); }, [t, dark]);
  useFrame(({ camera }, raw) => {
    const s = state.current, e = s.still ? 1 : 1 - Math.exp(-Math.min(raw, 0.05) * 8), c = camera as THREE.OrthographicCamera, u = Math.min(size.width / plan.view.w, size.height / plan.view.h); if (c.zoom !== u) { c.zoom = u; c.updateProjectionMatrix(); }
    if (root.current) { root.current.rotation.y += (s.tilt.x * 0.1 - root.current.rotation.y) * e; root.current.rotation.x += (-s.tilt.y * 0.06 - LEAN - root.current.rotation.x) * e; } if (dial.current) dial.current.rotation.z += (-s.turn * ((Math.PI * 2) / 9) - dial.current.rotation.z) * e; if (mode.current) mode.current.position.x += ((s.mode === "template" ? M[0].x : M[1].x) - mode.current.position.x) * e; if (++n.current === 3) onReady();
  });
  const cx = (M[0].x - M[0].w / 2 + M[1].x + M[1].w / 2) / 2, cw = M[1].x + M[1].w / 2 - M[0].x + M[0].w / 2;
  return (
    <group ref={root} rotation={[-LEAN, 0, 0]}>
      {/* the case: two halves with a dark seam between them */}
      <group position={[0, 0, 0.33]}><Slab w={B.w} h={B.h} r={0.42} d={0.4} bevel={0.11} color="#EDE8DD" rough={0.46} /></group><group position={[0, 0, -0.05]}><Slab w={B.w - 0.05} h={B.h - 0.05} r={0.4} d={0.06} bevel={0.01} color="#1E1D1B" rough={0.8} /></group><group position={[0, 0, -0.09]}><Slab w={B.w} h={B.h} r={0.42} d={0.5} bevel={0.16} color="#CFC9BC" rough={0.55} /></group>
      {[...plan.keys, D, { ...S, w: S.w * 0.98 }].map((k, i) => <mesh key={i} position={[k.x, k.y - 0.09, 0.3345]}><planeGeometry args={[k.w * 1.75, k.h * 1.7]} /><meshBasicMaterial map={dark} transparent opacity={0.34} depthWrite={false} /></mesh>)}
      <group position={[S.x, S.y, 0.364]}><Slab w={S.w} h={S.h} r={0.16} d={0.1} bevel={0.025} color="#141412" rough={0.28} /></group><mesh position={[S.x, S.y, 0.365]}><planeGeometry args={[S.w - 0.24, (S.w - 0.24) * (H / W)]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
      {/* glass: a faint slanted shine */}
      <mesh position={[S.x + S.w * 0.27, S.y, 0.37]} rotation={[0, 0, -0.35]}><planeGeometry args={[0.36, S.h * 0.86]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.035} depthWrite={false} /></mesh>
      {KEYS.map((k, i) => <Button3 key={k.id} i={i} plan={plan} state={state} />)}
      <RoundedBox args={[cw + 0.1, M[0].h, 0.05]} radius={0.024} smoothness={4} position={[cx, M[0].y, 0.33]}><meshStandardMaterial color="#1B1A18" roughness={0.8} /></RoundedBox>
      <group ref={mode} position={[M[1].x, M[1].y, 0.36]}><RoundedBox args={[Math.min(M[0].w, M[1].w) - 0.04, M[0].h - 0.1, 0.08]} radius={0.035} smoothness={4}><meshStandardMaterial color="#6B6861" roughness={0.45} /></RoundedBox></group>
      {[t.left, t.right].map((map, i) => <mesh key={i} position={[M[i].x, M[i].y, 0.41]}><planeGeometry args={[M[i].w * 0.94, M[i].w * 0.376]} /><meshBasicMaterial map={map} transparent toneMapped={false} depthWrite={false} /></mesh>)}
      <group position={[D.x, D.y, 0.33]}><mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[D.w / 2, D.w / 2 + 0.03, 0.06, 48]} /><meshStandardMaterial color="#1B1A18" roughness={0.8} /></mesh>
        <group ref={dial}><mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.12]}><cylinderGeometry args={[D.w * 0.41, D.w * 0.45, 0.22, 48]} /><meshStandardMaterial color="#F6F3EC" roughness={0.35} /></mesh>{Array.from({ length: 24 }, (_, i) => <mesh key={i} position={[Math.sin((i / 24) * Math.PI * 2) * D.w * 0.435, Math.cos((i / 24) * Math.PI * 2) * D.w * 0.435, 0.1]} rotation={[0, 0, (-i / 24) * Math.PI * 2]}><boxGeometry args={[0.022, 0.03, 0.16]} /><meshStandardMaterial color="#CFCABF" roughness={0.5} /></mesh>)}<mesh position={[0, D.w * 0.31, 0.235]}><circleGeometry args={[0.035, 20]} /><meshBasicMaterial color="#D93A2B" toneMapped={false} /></mesh></group>
        <mesh position={[0, -0.02, 0.236]}><planeGeometry args={[D.w * 0.62, D.w * 0.62]} /><meshBasicMaterial map={t.abh} transparent toneMapped={false} depthWrite={false} /></mesh></group>
      <mesh position={[B.w > B.h ? plan.keys[1].x : 0, -B.h / 2 + 0.24, 0.334]}><planeGeometry args={[1.4, 0.2]} /><meshBasicMaterial map={t.name} transparent toneMapped={false} depthWrite={false} /></mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, y]) => <mesh key={`${x}${y}`} position={[x * (B.w / 2 - 0.17), y * (B.h / 2 - 0.17), 0.333]}><circleGeometry args={[0.035, 6]} /><meshStandardMaterial color="#A39E93" roughness={0.4} metalness={0.4} /></mesh>)}
    </group>
  );
}
/** The ABH handheld, seen from the front so the real buttons of the page lie exactly over its keys. */
export default function DeviceCanvas({ run, ...p }: Props) {
  return <Canvas orthographic frameloop={run ? "always" : "never"} dpr={sharp()} camera={{ near: 0.1, far: 40, position: [0, 0, 12], zoom: 100 }} gl={GL} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}><Studio low /><Device {...p} /></Canvas>;
}
