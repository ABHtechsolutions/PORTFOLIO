import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { StepId, TileId } from "@/data/steps";
import { clamp, ease } from "./timeline";

/** Every object in the steps section, built from simple shapes. Each one fits in a box about two units wide, facing the viewer. */
type V3 = [number, number, number];
type At = { p?: V3; r?: V3; s?: V3 | number };
const INK = "#1B1A20", CREAM = "#FFF8EA", WHITE = "#FFFFFF", SUN = "#FFC42E", SKY = "#4C8DFF", ROSE = "#FF6F91", MINT = "#2FC79A", LILAC = "#8E6BFF", STEEL = "#C9CDD6";

export class Prop {
  root = new THREE.Group(); /** Plays the scene: `k` 0 to 1 is the story, `t` the time in seconds for small movements. */ play: (k: number, t: number) => void = () => {}; shade: THREE.Mesh | null = null; private power = 1; private last = ""; private mats = new Map<string, THREE.MeshPhysicalMaterial>(); private bin: { dispose(): void }[] = []; private glows: { m: THREE.MeshBasicMaterial; o: number }[] = [];
  constructor(private fine: number) {}
  private n(v: number) { return Math.max(6, Math.round(v * this.fine)); }
  mat(c: string, kind: "clay" | "gloss" | "glass" = "clay") {
    const k = c + kind; let m = this.mats.get(k); if (m) return m;
    m = kind === "glass" ? new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.42, emissive: "#FFD35A", emissiveIntensity: 0.35, depthWrite: false }) : new THREE.MeshPhysicalMaterial({ color: c, roughness: kind === "gloss" ? 0.26 : 0.55, clearcoat: kind === "gloss" ? 0.8 : 0.22, clearcoatRoughness: kind === "gloss" ? 0.15 : 0.4 });
    m.userData.base = m.color.clone(); m.userData.shine = m.emissiveIntensity; this.mats.set(k, m); return m;
  }
  add(g: THREE.BufferGeometry, m: THREE.Material, at: At = {}, to: THREE.Object3D = this.root) { this.bin.push(g); const o = new THREE.Mesh(g, m), s = at.s ?? 1; o.position.set(...(at.p ?? [0, 0, 0])); o.rotation.set(...(at.r ?? [0, 0, 0])); if (typeof s === "number") o.scale.setScalar(s); else o.scale.set(...s); o.castShadow = o.receiveShadow = !(m as THREE.MeshPhysicalMaterial).transparent; to.add(o); return o; }
  box(w: number, h: number, d: number, r: number, c: string, at?: At, to?: THREE.Object3D) { return this.add(new RoundedBoxGeometry(w, h, d, this.n(5), Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), this.mat(c), at, to); }
  /** A flat shape with round corners, a real corner radius and a soft edge. */
  slab(w: number, h: number, d: number, r: number, c: string, at: At = {}, to?: THREE.Object3D, gloss = false) { return this.shape(rounded(w, h, r), d, c, at, to, gloss); }
  shape(s: THREE.Shape, d: number, c: string, at: At = {}, to?: THREE.Object3D, gloss = false) { const b = Math.min(0.045, d * 0.42), g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: this.n(5), curveSegments: this.n(22) }); g.translate(0, 0, -(d - b * 2) / 2); return this.add(g, this.mat(c, gloss ? "gloss" : "clay"), at, to); }
  ball(r: number, c: string, at?: At, to?: THREE.Object3D, gloss = true) { return this.add(new THREE.SphereGeometry(r, this.n(40), this.n(28)), this.mat(c, gloss ? "gloss" : "clay"), at, to); }
  rod(r: number, h: number, c: string, at?: At, to?: THREE.Object3D) { return this.add(new THREE.CapsuleGeometry(r, h, this.n(8), this.n(20)), this.mat(c), at, to); }
  turn(pts: [number, number][], c: string, at?: At, to?: THREE.Object3D, kind: "clay" | "gloss" | "glass" = "gloss") { return this.add(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(this.n(48)), this.n(56)), this.mat(c, kind), at, to); }
  wire(pts: V3[], r: number, c: string, closed = false, to?: THREE.Object3D, soft = false) { const cv = soft ? new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed) : path(pts, closed); return this.add(new THREE.TubeGeometry(cv, this.n(pts.length * 22), r, this.n(9), closed), this.mat(c), {}, to); }
  glow(c: string, size: number, o: number, at: At = {}, to: THREE.Object3D = this.root) { const m = new THREE.MeshBasicMaterial({ map: halo(), color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false }); this.bin.push(m); this.glows.push({ m, o }); const g = this.add(new THREE.PlaneGeometry(size, size), m, at, to); g.castShadow = g.receiveShadow = false; return g; }
  /** Gives one mesh a colour of its own that can be filled in: 0 is unpainted, 1 is its real colour. */
  own(o: THREE.Mesh) { const m = (o.material as THREE.MeshPhysicalMaterial).clone(), base = (o.material as THREE.MeshPhysicalMaterial).userData.base as THREE.Color; m.userData = { base: base.clone(), full: base.clone(), shine: (o.material as THREE.MeshPhysicalMaterial).userData.shine }; o.material = m; this.mats.set(`own${this.mats.size}`, m); return (f: number, bare: THREE.Color) => { (m.userData.base as THREE.Color).copy(bare).lerp(m.userData.full as THREE.Color, f); this.last = ""; }; }
  /** How strongly the glowing parts shine. */
  shine(v: number) { if (Math.abs(v - this.power) > 0.004) { this.power = v; this.last = ""; } }
  /** 1 is fully lit; lower values let the colours sink into the card behind. */
  light(k: number, into: THREE.Color) { const key = `${k.toFixed(3)}${into.getHexString()}`; if (key === this.last) return; this.last = key; const c = into, w = this.power; for (const m of this.mats.values()) { m.color.copy(m.userData.base as THREE.Color).lerp(c, (1 - k) * 0.62); m.emissiveIntensity = (m.userData.shine as number) * k * k * w; m.envMapIntensity = 0.35 + 0.65 * k; } for (const g of this.glows) g.m.opacity = g.o * k * k * w; }
  dispose() { this.bin.forEach((x) => x.dispose()); this.mats.forEach((m) => m.dispose()); }
}
const rounded = (w: number, h: number, r: number, s: THREE.Shape | THREE.Path = new THREE.Shape()) => { const x = -w / 2, y = -h / 2, q = Math.min(r, w / 2, h / 2); s.moveTo(x + q, y); s.lineTo(x + w - q, y); s.absarc(x + w - q, y + q, q, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - q); s.absarc(x + w - q, y + h - q, q, 0, Math.PI / 2, false); s.lineTo(x + q, y + h); s.absarc(x + q, y + h - q, q, Math.PI / 2, Math.PI, false); s.lineTo(x, y + q); s.absarc(x + q, y + q, q, Math.PI, Math.PI * 1.5, false); return s as THREE.Shape; };
const path = (pts: V3[], closed: boolean) => { const c = new THREE.CurvePath<THREE.Vector3>(), v = pts.map((p) => new THREE.Vector3(...p)); for (let i = 1; i < v.length; i++) c.add(new THREE.LineCurve3(v[i - 1], v[i])); if (closed) c.add(new THREE.LineCurve3(v[v.length - 1], v[0])); return c; };
let HALO: THREE.CanvasTexture | null = null;
/** A soft round light, shared by every glow and never thrown away. */
function halo() { if (HALO) return HALO; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,.5)"); r.addColorStop(0.65, "rgba(255,255,255,.12)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return (HALO = new THREE.CanvasTexture(c)); }

/** A small overshoot, for things that pop in. */
const back = (v: number) => { const c = 1.7, t = v - 1; return v <= 0 ? 0 : 1 + (c + 1) * t * t * t + c * t * t; };

/* ---- shared pieces ---- */
function bulb(p: Prop, to: THREE.Object3D, glass: string) {
  p.turn([[0, 0.98], [0.3, 0.93], [0.55, 0.72], [0.65, 0.4], [0.58, 0.08], [0.4, -0.2], [0.3, -0.42], [0.29, -0.5]], glass, {}, to, "glass");
  p.ball(0.3, "#FFE58A", { p: [0, 0.32, 0], s: [1, 1.12, 1] }, to).castShadow = false;
  p.wire([[-0.1, -0.46, 0.02], [-0.13, 0.02, 0.05], [-0.2, 0.26, 0.31], [-0.09, 0.4, 0.33], [0, 0.24, 0.35], [0.09, 0.4, 0.33], [0.2, 0.26, 0.31], [0.13, 0.02, 0.05], [0.1, -0.46, 0.02]], 0.026, "#F08A12", false, to, true);
  p.turn([[0, -0.47], [0.3, -0.48], [0.335, -0.53], [0.3, -0.585], [0.335, -0.64], [0.3, -0.695], [0.325, -0.75], [0.27, -0.81], [0.14, -0.87]], STEEL, {}, to); p.ball(0.135, INK, { p: [0, -0.87, 0], s: [1, 0.62, 1] }, to);
}
function pencil(p: Prop, to: THREE.Object3D) {
  const hex = (r1: number, r2: number, h: number, c: string, y: number, sides = 6) => p.add(new THREE.CylinderGeometry(r1, r2, h, sides), p.mat(c, "gloss"), { p: [0, y, 0], r: [0, Math.PI / 6, 0] }, to);
  hex(0.23, 0.23, 1.14, SUN, 0.12); hex(0.23, 0.075, 0.36, "#F6D9AE", -0.63, 24); hex(0.076, 0.012, 0.13, INK, -0.872, 20); hex(0.238, 0.238, 0.17, STEEL, 0.77, 32); p.add(new THREE.CapsuleGeometry(0.21, 0.13, 8, 28), p.mat(ROSE), { p: [0, 0.92, 0] }, to);
}
function rocket(p: Prop, to: THREE.Object3D, body = WHITE) {
  p.turn([[0, 0.98], [0.07, 0.92], [0.24, 0.64], [0.34, 0.24], [0.345, -0.12], [0.27, -0.46], [0.2, -0.56], [0, -0.57]], body, {}, to);
  p.turn([[0, 1.0], [0.078, 0.925], [0.19, 0.745], [0.247, 0.635], [0.236, 0.625], [0, 0.6]], ROSE, {}, to);
  p.add(new THREE.TorusGeometry(0.145, 0.042, 14, 40), p.mat(INK, "gloss"), { p: [0, 0.24, 0.318] }, to); p.ball(0.135, "#8FD0FF", { p: [0, 0.24, 0.3], s: [1, 1, 0.42] }, to);
  p.turn([[0, -0.52], [0.19, -0.53], [0.22, -0.68], [0.2, -0.7], [0, -0.66]], INK, {}, to);
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, 0.12); s.bezierCurveTo(0.24, 0.04, 0.35, -0.16, 0.34, -0.5); s.bezierCurveTo(0.25, -0.38, 0.12, -0.32, -0.02, -0.33); s.closePath(); g.rotation.y = [-0.12, Math.PI + 0.12, -Math.PI / 2][i]; to.add(g); p.shape(s, 0.085, ROSE, { p: [0.265, -0.18, 0] }, g, true); }
}
function flame(p: Prop, to: THREE.Object3D) { p.turn([[0, 0], [0.17, -0.06], [0.2, -0.22], [0.1, -0.5], [0, -0.72]], "#FF8A1F", { p: [0, -0.66, 0] }, to, "gloss").castShadow = false; p.turn([[0, 0], [0.1, -0.05], [0.115, -0.16], [0.05, -0.34], [0, -0.44]], "#FFE27A", { p: [0, -0.66, 0.1] }, to, "gloss").castShadow = false; }
/** A pointer like the one on a computer, with a small round tag. */
function cursor(p: Prop, c: string, at: At, to: THREE.Object3D) { const g = new THREE.Group(), s = new THREE.Shape(), k = 0.4; g.position.set(...at.p!); g.rotation.z = at.r?.[2] ?? 0; ([[0, 0], [0, -1], [0.26, -0.76], [0.42, -1.12], [0.6, -1.04], [0.44, -0.69], [0.78, -0.66]] as const).forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x * k, y * k)); s.closePath(); to.add(g); p.shape(s, 0.1, c, {}, g, true); p.slab(0.42, 0.17, 0.08, 0.085, c, { p: [0.5, -0.5, 0] }, g, true); p.slab(0.24, 0.035, 0.02, 0.017, WHITE, { p: [0.5, -0.5, 0.045] }, g); return g; }
const heart = () => { const s = new THREE.Shape(); s.moveTo(0, -0.17); s.bezierCurveTo(-0.3, 0.03, -0.15, 0.24, 0, 0.1); s.bezierCurveTo(0.15, 0.24, 0.3, 0.03, 0, -0.17); return s; };

/** The finished page: a small, made-up website with a picture, words and a button. */
function page(p: Prop, to: THREE.Object3D) {
  p.slab(1.72, 1.98, 0.13, 0.15, CREAM, {}, to); p.slab(1.72, 0.25, 0.05, 0.12, INK, { p: [0, 0.865, 0.07] }, to); ([ROSE, SUN, MINT] as const).forEach((c, i) => p.ball(0.043, c, { p: [-0.71 + i * 0.13, 0.865, 0.105] }, to));
  p.slab(1.5, 0.74, 0.07, 0.09, SKY, { p: [0, 0.32, 0.085] }, to); p.ball(0.15, SUN, { p: [0.42, 0.45, 0.13], s: [1, 1, 0.4] }, to);
  const hill = (x: number, w: number, h: number, c: string, z: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.bezierCurveTo(-w / 4, h * 1.25, w / 4, h * 1.25, w / 2, 0); s.closePath(); p.shape(s, 0.045, c, { p: [x, -0.035, z] }, to); }; hill(-0.28, 0.9, 0.38, MINT, 0.13); hill(0.3, 0.84, 0.26, "#1E9E7A", 0.155);
  p.slab(1.06, 0.1, 0.05, 0.05, INK, { p: [-0.22, -0.19, 0.085] }, to); p.slab(1.34, 0.05, 0.035, 0.025, "#BFB7A6", { p: [-0.08, -0.335, 0.08] }, to); p.slab(1.1, 0.05, 0.035, 0.025, "#BFB7A6", { p: [-0.2, -0.43, 0.08] }, to);
  for (const [x, c] of [[-0.52, ROSE], [0, SUN], [0.52, LILAC]] as const) p.slab(0.46, 0.26, 0.06, 0.06, c, { p: [x, -0.65, 0.085] }, to); p.shape(heart(), 0.05, WHITE, { p: [-0.52, -0.66, 0.13], s: 0.42 }, to); p.ball(0.06, WHITE, { p: [0, -0.65, 0.12], s: [1, 1, 0.5] }, to); p.slab(0.16, 0.1, 0.05, 0.03, WHITE, { p: [0.52, -0.65, 0.125] }, to);
  p.slab(0.62, 0.15, 0.08, 0.075, MINT, { p: [-0.44, -0.875, 0.09] }, to, true);
}

/* ---- the four floating tiles ---- */
const TILE: Record<TileId, string> = { bulb: LILAC, pencil: SKY, palette: "#FF8A5B", rocket: MINT };
export function makeTile(id: TileId, fine: number) {
  const p = new Prop(fine), g = new THREE.Group(); p.root.add(g); p.slab(1.8, 1.8, 0.42, 0.46, TILE[id], {}, g, true); p.shade = p.glow("#4A3A22", 3.1, 0.34, { p: [0.12, -0.42, -0.75], s: [1, 0.92, 1] }); const t = new THREE.Group(); t.position.z = 0.42; g.add(t);
  if (id === "bulb") { t.scale.setScalar(0.72); t.rotation.z = 0.16; t.position.set(0.02, -0.02, 0.62); bulb(p, t, "#FFF1BE"); }
  if (id === "pencil") { t.scale.setScalar(0.8); t.rotation.set(0.12, 0.2, -0.72); t.position.set(0.02, 0.02, 0.44); pencil(p, t); p.wire([[-0.6, -0.62, 0.225], [-0.36, -0.7, 0.225], [-0.12, -0.58, 0.225], [0.14, -0.68, 0.225], [0.42, -0.58, 0.225]], 0.035, WHITE, false, g, true); }
  if (id === "palette") { t.position.z = 0.33; const s = new THREE.Shape(); s.moveTo(0.0, 0.62); s.bezierCurveTo(0.52, 0.64, 0.74, 0.28, 0.66, -0.02); s.bezierCurveTo(0.58, -0.3, 0.26, -0.1, 0.18, -0.26); s.bezierCurveTo(0.1, -0.44, 0.22, -0.58, -0.04, -0.62); s.bezierCurveTo(-0.52, -0.62, -0.7, -0.26, -0.68, 0.04); s.bezierCurveTo(-0.64, 0.4, -0.36, 0.62, 0, 0.62); const h = new THREE.Path(); h.absarc(0.0, -0.36, 0.1, 0, Math.PI * 2, true); s.holes.push(h); p.shape(s, 0.16, CREAM, {}, t, true); for (const [x, y, c, r] of [[-0.4, 0.02, ROSE, 0.135], [-0.26, 0.34, SUN, 0.14], [0.08, 0.42, MINT, 0.13], [0.4, 0.22, SKY, 0.135]] as const) p.ball(r, c, { p: [x, y, 0.08], s: [1, 1, 0.55] }, t); }
  if (id === "rocket") { t.scale.setScalar(0.74); t.rotation.set(0.1, 0.25, -0.62); t.position.set(0.08, 0.1, 0.5); rocket(p, t); flame(p, t); }
  return p;
}

/* ---- the four scenes inside the cards ---- */
export function makeScene(id: StepId, fine: number) {
  const p = new Prop(fine), g = p.root;
  if (id === "idea") {
    p.glow("#FFE9A6", 4.1, 0.85, { p: [0, 0.22, -0.9] }); const b = new THREE.Group(); b.rotation.set(0.05, 0.1, 0.13); b.scale.setScalar(1.1); b.position.set(0, -0.06, 0); g.add(b); bulb(p, b, "#FFF3C4"); p.glow("#FFF1B8", 1.9, 0.7, { p: [0, 0.34, 0.4] }, b);
    const rays: THREE.Mesh[] = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (-0.13 + (i / 8) * 1.26), r = 1.16 + (i % 2) * 0.07; rays.push(p.rod(0.045, i % 2 ? 0.1 : 0.2, SUN, { p: [Math.cos(a) * r - 0.05, 0.3 + Math.sin(a) * r, 0], r: [0, 0, a - Math.PI / 2] })); }
    const home = rays.map((r) => r.position.clone()), mid = new THREE.Vector3(-0.05, 0.3, 0);
    p.play = (k, t) => { const flick = k > 0.06 && k < 0.34 ? (Math.sin(k * 190) > 0.1 ? 0.75 : 0.12) : 0, on = Math.max(flick * (k < 0.34 ? 1 : 0), ease(k, 0.32, 0.6)); p.shine(on * (1 + Math.sin(t * 2.1) * 0.05)); b.rotation.z = 0.13 + Math.sin(t * 1.1) * 0.025; b.position.y = -0.06 + Math.sin(t * 1.4) * 0.025 - (1 - ease(k, 0, 0.3)) * 0.05; b.scale.setScalar(1.02 + 0.08 * back(clamp((k - 0.3) / 0.3))); rays.forEach((r, i) => { const v = back(clamp((k - 0.42 - i * 0.03) / 0.26)); r.visible = v > 0.01; r.scale.setScalar(Math.max(0.001, v)); r.position.copy(mid).lerp(home[i], 0.72 + v * 0.28 + Math.sin(t * 2 + i) * 0.008); }); };
  }
  if (id === "concept") {
    const t = new THREE.Group(); t.rotation.set(-0.08, -0.34, 0.03); g.add(t); const lines: THREE.Mesh[] = [], L = "#F4EFE4", box = (x: number, y: number, w: number, h: number, r = 0.021) => pen([[x - w / 2, y - h / 2, 0], [x + w / 2, y - h / 2, 0], [x + w / 2, y + h / 2, 0], [x - w / 2, y + h / 2, 0]], r, L, true, t);
    function pen(...a: Parameters<Prop["wire"]>) { const m = p.wire(...a); lines.push(m); return m; }
    const board = p.slab(1.78, 2.04, 0.06, 0.1, "#3A3944", { p: [0, 0, -0.09] }, t); board.castShadow = false;
    box(0, 0, 1.72, 1.98, 0.026); pen([[-0.86, 0.74, 0], [0.86, 0.74, 0]], 0.021, L, false, t); for (let i = 0; i < 3; i++) p.add(new THREE.TorusGeometry(0.04, 0.014, 8, 20), p.mat(L), { p: [-0.71 + i * 0.13, 0.865, 0] }, t);
    box(0, 0.32, 1.5, 0.66); pen([[-0.75, -0.01, 0], [0.75, 0.65, 0]], 0.014, L, false, t); pen([[-0.75, 0.65, 0], [0.75, -0.01, 0]], 0.014, L, false, t);
    for (const [x, y, w] of [[-0.22, -0.19, 1.06], [-0.08, -0.335, 1.34], [-0.2, -0.45, 1.1]]) pen([[x - w / 2, y, 0], [x + w / 2, y, 0]], y > -0.2 ? 0.035 : 0.019, L, false, t);
    for (const x of [-0.52, 0, 0.52]) box(x, -0.72, 0.44, 0.3); const one = cursor(p, SUN, { p: [0.62, 0.42, 0.34], r: [0, 0, 0.12] }, t), two = cursor(p, ROSE, { p: [-0.98, -0.5, 0.4], r: [0, 0, 0.08] }, t);
    // the two pointers visit the parts of the page while the lines appear under them
    const trip = (pts: V3[]) => new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), a = trip([[-0.8, 0.95, 0.34], [0.7, 0.7, 0.34], [-0.6, 0.1, 0.34], [0.5, 0.3, 0.34], [0.62, 0.42, 0.34]]), c = trip([[0.5, -0.9, 0.4], [-0.6, -0.2, 0.4], [0.4, -0.45, 0.4], [-0.4, -0.8, 0.4], [-0.98, -0.5, 0.4]]);
    p.play = (k, s) => { lines.forEach((m, i) => { const v = i ? ease(k, 0.06 + (i / lines.length) * 0.62, 0.24 + (i / lines.length) * 0.7) : 0.3 + 0.7 * ease(k, 0, 0.25), n = m.geometry.index!.count, ring = 6 * (m.geometry as THREE.TubeGeometry).parameters.radialSegments; m.visible = v > 0.002; m.geometry.setDrawRange(0, Math.round((n / ring) * v) * ring); }); const v = ease(k, 0, 0.92), pop = back(clamp(k / 0.16)); for (const [o, w, f] of [[one, a, 0], [two, c, 2]] as const) { w.getPointAt(v, o.position); o.position.x += Math.sin(s * 1.6 + f) * 0.035; o.position.y += Math.cos(s * 1.3 + f) * 0.035; o.visible = pop > 0.01; o.scale.setScalar(Math.max(0.001, pop)); } t.rotation.y = -0.34 + Math.sin(s * 0.8) * 0.03; };
  }
  if (id === "design") {
    const t = new THREE.Group(); t.rotation.set(-0.06, 0.32, -0.03); g.add(t); page(p, t);
    const brush = new THREE.Group(); brush.position.set(0.78, -0.42, 0.55); brush.rotation.set(0.2, -0.15, 0.62); brush.scale.setScalar(0.62); g.add(brush); p.rod(0.085, 0.95, SUN, { p: [0, 0.62, 0] }, brush); p.add(new THREE.CylinderGeometry(0.135, 0.15, 0.26, 28), p.mat(STEEL, "gloss"), { p: [0, 0.02, 0] }, brush); p.turn([[0, 0.02], [0.15, 0], [0.185, -0.16], [0.12, -0.36], [0, -0.52]], ROSE, { p: [0, -0.1, 0] }, brush, "clay");
    const balls: THREE.Mesh[] = []; for (const [x, y, z, c, r] of [[-1.05, 0.62, 0.3, SUN, 0.15], [-1.12, 0.22, 0.42, ROSE, 0.11], [1.04, 0.78, 0.1, MINT, 0.13], [-0.98, -0.72, 0.4, SKY, 0.13]] as const) balls.push(p.ball(r, c, { p: [x, y, z] }));
    // the page starts unpainted; the brush goes down in sweeps and every part takes its colour as it passes
    const parts = (t.children.filter((o) => (o as THREE.Mesh).isMesh) as THREE.Mesh[]).map((o) => ({ f: p.own(o), y: o.position.y, was: -1 })), bare = new THREE.Color("#D9D3C6"), sheet = new THREE.Color("#EFEAE0");
    p.play = (k, s) => { const v = ease(k, 0.02, 0.82), top = 1.05 - v * 2.2; parts.forEach((q, i) => { const f = ease((q.y - top + 0.12) / 0.42); if (Math.abs(f - q.was) > 0.004) { q.was = f; q.f(f, i ? bare : sheet); } }); const rest = ease(k, 0.8, 1), x = Math.sin(v * Math.PI * 7) * 0.62, y = 0.95 - v * 1.75; brush.position.set(x + (0.78 - x) * rest, y + (-0.42 - y) * rest + Math.sin(s * 1.5) * 0.02, 0.55); brush.rotation.z = 0.62 + Math.cos(v * Math.PI * 7) * 0.22 * (1 - rest); balls.forEach((b, i) => { const w = back(clamp((k - 0.34 - i * 0.13) / 0.24)); b.visible = w > 0.01; b.scale.setScalar(Math.max(0.001, w)); b.position.z = 0.3 + Math.sin(s * 1.4 + i * 1.7) * 0.05; }); t.rotation.y = 0.32 + Math.sin(s * 0.8 + 1) * 0.03; };
  }
  if (id === "launch") {
    p.glow("#FFFFFF", 3.4, 0.3, { p: [0, -0.5, -1] }); const t = new THREE.Group(); t.rotation.set(-0.12, -0.3, 0.16); t.position.set(-0.24, 0.12, -0.12); t.scale.setScalar(0.82); g.add(t); page(p, t);
    const r = new THREE.Group(); r.position.set(0.58, 0.2, 0.5); r.rotation.set(0.05, -0.2, -0.16); r.scale.setScalar(0.92); g.add(r); rocket(p, r); const fire = new THREE.Group(); r.add(fire); flame(p, fire); const puffs: THREE.Mesh[] = [], stars: THREE.Mesh[] = [];
    for (const [x, y, z, s] of [[-0.92, -1.0, 0.1, 0.3], [-0.55, -1.08, 0.35, 0.36], [-0.12, -1.12, 0.2, 0.32], [0.3, -1.06, 0.45, 0.38], [0.74, -1.08, 0.25, 0.34], [1.06, -0.98, 0.05, 0.24]]) puffs.push(p.ball(s, WHITE, { p: [x, y, z], s: [1, 0.86, 0.9] }, g, false));
    for (const [x, y] of [[-1.08, 0.86], [1.1, 0.98], [1.18, 0.2]]) { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? 0.045 : 0.13; s[i ? "lineTo" : "moveTo"](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); stars.push(p.shape(s, 0.05, SUN, { p: [x, y, 0] }, g, true)); }
    // it shakes, the clouds roll out, then the page and the rocket rise together
    const spots = puffs.map((o) => o.position.clone());
    p.play = (k, s) => { const shake = ease(k, 0.06, 0.2) * (1 - ease(k, 0.42, 0.6)), up = ease(k, 0.3, 0.94), burn = ease(k, 0.1, 0.32), q = Math.sin(k * 260) * 0.018 * shake, hover = Math.sin(s * 1.7) * 0.03 * up; r.position.set(0.58 + q, -0.32 + up * 0.52 + hover, 0.5); t.position.set(-0.24 - q, -0.2 + up * 0.32 + hover * 0.6, -0.12); t.rotation.z = 0.02 + up * 0.14; r.rotation.z = -0.04 - up * 0.12; fire.visible = burn > 0.01; fire.position.y = -0.66 * (1 - burn); fire.scale.set(0.7 + burn * 0.3, Math.max(0.001, burn * (0.94 + Math.sin(s * 23) * 0.06)), 0.7 + burn * 0.3); puffs.forEach((o, i) => { const v = ease(k, 0.1 + i * 0.02, 0.5 + i * 0.03), w = 0.55 + v * 0.45 + Math.sin(s * 1.2 + i) * 0.015; o.position.set(spots[i].x * (0.55 + v * 0.45), spots[i].y - (1 - v) * 0.12, spots[i].z); o.scale.set(w, w * 0.86, w * 0.9); }); stars.forEach((o, i) => { const v = back(clamp((k - 0.62 - i * 0.08) / 0.2)); o.visible = v > 0.01; o.scale.setScalar(Math.max(0.001, v)); o.rotation.z = Math.sin(s * 0.9 + i) * 0.2; }); };
  }
  return p;
}
