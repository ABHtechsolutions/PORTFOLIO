import * as THREE from "three";
import type { HairStyle } from "./config";

/** Joint values tweened by GSAP and read by the render loop. Angles in radians. */
export const REST = {
  armLx: -0.55, armLz: 0.1, elbLx: -1.02, elbLz: 0,
  armRx: -0.55, armRz: -0.1, elbRx: -1.02, elbRz: 0,
  propX: 0, propY: 0, propZ: 0, propSpin: 0, propTilt: 0,
  headX: 0, headZ: 0, jump: 0, squash: 0, step: 0, smile: 0, light: 0,
  // used by the page guide
  turn: 0, walk: 0, stride: 0, prop: 1, thumb: 0, armLs: 1, armRs: 1, talk: 0, shut: 0, /** Raised eyebrows, and one closed eye. */ brow: 0, wink: 0, /** Head down, with the neck and shoulders following. */ bow: 0, /** For the large portrait in the hero: a shorter neck, and lids that sit a little higher. */ near: 0, awake: 0,
};
export type Pose = typeof REST;

/** Straight-arm angles and stretch that put a hand at a point in body space. `side` 1 is the character's arm on screen right. */
export function reach(side: 1 | -1, x: number, y: number, z: number): Partial<Pose> {
  const dx = x - side * 0.3, dy = y - 0.91, dz = z, len = Math.hypot(dx, dy, dz) || 1, rz = Math.asin(THREE.MathUtils.clamp(dx / len, -1, 1));
  const rx = Math.atan2(-dz, -dy), s = THREE.MathUtils.clamp(len / 0.53, 0.8, 1.9);
  return side === 1 ? { armLx: rx, armLz: rz, elbLx: 0, elbLz: 0, armLs: s } : { armRx: rx, armRz: rz, elbRx: 0, elbRz: 0, armRs: s };
}

/** Story values, 0..1. */
export const STORY0 = { bulb: 0, travel: 0, sketch: 0, fill: 0, glow: 0 };
export type Story = typeof STORY0;
export type Look = { x: number; y: number; /** what is being said, for the mouth */ say?: string };
export type Quality = { seg: number; low: boolean };

const TORSO: [number, number][] = [[0.001, 0], [0.24, 0], [0.345, 0.05], [0.385, 0.2], [0.362, 0.4], [0.29, 0.58], [0.19, 0.69], [0.1, 0.735], [0.001, 0.74]];
const curve = new THREE.CatmullRomCurve3(TORSO.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "catmullrom", 0.4);

function profile(from = 0, to = 1, offset = 0, n = 40) {
  return Array.from({ length: n + 1 }, (_, i) => { const p = curve.getPointAt(from + (to - from) * (i / n)); return new THREE.Vector2(Math.max(0.001, p.x + offset), p.y); });
}
const around = (p: THREE.Vector2, a: number) => new THREE.Vector3(Math.sin(a) * p.x, p.y, Math.cos(a) * p.x);
/** Point on the torso surface at height `y` and angle `a` (0 = front). */
export function onTorso(y: number, a: number, offset = 0) {
  let i = 1; while (i < TORSO.length - 2 && TORSO[i + 1][1] < y) i++;
  const [r0, y0] = TORSO[i], [r1, y1] = TORSO[i + 1];
  return around(new THREE.Vector2(r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1) + offset, y), a);
}
export const torsoGeometry = (q: Quality) => new THREE.LatheGeometry(profile(), q.seg);
export const tube = (pts: THREE.Vector3[], r: number, n = 32, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n, r, 10, closed);

/** A cloth panel that follows the torso, with a rounded piping around its border. */
export function panelGeometry(from: number, to: number, half: number, q: Quality) {
  const pts = profile(from, to, 0.02), last = pts[pts.length - 1], border: THREE.Vector3[] = [];
  pts.forEach((p) => border.push(around(p, -half)));
  for (let i = 1; i < 16; i++) border.push(around(last, -half + (i / 16) * half * 2));
  [...pts].reverse().forEach((p) => border.push(around(p, half)));
  for (let i = 1; i < 24; i++) border.push(around(pts[0], half - (i / 24) * half * 2));
  return { cloth: new THREE.LatheGeometry(pts, q.seg, -half, half * 2), piping: tube(border, 0.013, q.low ? 90 : 180, true), top: last };
}
export function apronGeometry(q: Quality) {
  const { cloth, piping, top } = panelGeometry(0.3, 0.83, 1.12, q);
  const strap = (s: number) => tube([around(top, s * 0.75), new THREE.Vector3(s * 0.17, 0.72, 0.12), new THREE.Vector3(s * 0.15, 0.75, -0.05), new THREE.Vector3(s * 0.06, 0.66, -0.25)], 0.022, 24);
  return { cloth, piping, strapL: strap(1), strapR: strap(-1) };
}

/** Smile that follows the curve of the head. */
export function smileGeometry() {
  return tube([-1, -0.5, 0, 0.5, 1].map((t) => { const x = t * 0.1, y = -0.045 * (1 - t * t); return new THREE.Vector3(x, y, -0.35 * x * x - 0.1 * y * y); }), 0.012, 24);
}

/** Hairlines: height on the head (-1 chin, 1 crown) at each angle away from the front (0..PI). */
const HAIRLINE: Record<HairStyle, { line: [number, number][]; thick: number }> = {
  bun: { line: [[0, 0.72], [0.35, 0.5], [0.8, 0.3], [1.2, -0.1], [1.45, -0.12], [1.9, -0.35], [2.4, -0.62], [3.15, -0.7]], thick: 0.562 },
  short: { line: [[0, 0.55], [0.7, 0.46], [1.05, 0.1], [1.3, -0.2], [1.5, -0.12], [1.9, -0.35], [3.15, -0.62]], thick: 0.55 },
  curls: { line: [[0, 0.52], [0.7, 0.4], [1.1, 0.1], [1.4, 0.0], [1.9, -0.3], [3.15, -0.55]], thick: 0.56 },
  bob: { line: [[0, 0.46], [0.35, 0.38], [0.6, 0.24], [1.15, -0.72], [1.6, -0.84], [3.15, -0.88]], thick: 0.6 },
  long: { line: [[0, 0.62], [0.3, 0.5], [0.65, 0.3], [1.05, -0.35], [1.4, -0.8], [3.15, -0.9]], thick: 0.585 },
  wavy: { line: [[0, 0.44], [0.4, 0.5], [0.75, 0.24], [1.1, -0.45], [1.5, -0.8], [3.15, -0.88]], thick: 0.6 },
  crop: { line: [[0, 0.66], [0.6, 0.6], [0.95, 0.28], [1.2, -0.02], [1.45, 0.02], [1.9, -0.25], [3.15, -0.5]], thick: 0.538 },
  quiff: { line: [[0, 0.62], [0.6, 0.55], [0.98, 0.2], [1.25, -0.16], [1.5, -0.08], [1.9, -0.3], [3.15, -0.58]], thick: 0.545 },
  ponytail: { line: [[0, 0.62], [0.4, 0.5], [0.85, 0.24], [1.15, -0.02], [1.45, -0.02], [1.9, -0.25], [2.5, -0.5], [3.15, -0.6]], thick: 0.552 },
  buns: { line: [[0, 0.5], [0.45, 0.44], [0.9, 0.2], [1.2, -0.12], [1.45, -0.1], [1.9, -0.32], [3.15, -0.62]], thick: 0.556 },
  afro: { line: [[0, 0.55], [0.7, 0.42], [1.1, 0.14], [1.4, 0.0], [1.9, -0.3], [3.15, -0.55]], thick: 0.6 },
};
export function hairlineAt(style: HairStyle, angle: number) {
  const L = HAIRLINE[style].line; let i = 0; while (i < L.length - 2 && L[i + 1][0] < angle) i++;
  const k = Math.min(1, Math.max(0, (angle - L[i][0]) / (L[i + 1][0] - L[i][0]))), e = k * k * (3 - 2 * k);
  return L[i][1] + (L[i + 1][1] - L[i][1]) * e;
}
/** Moulded hair: one sphere that sinks into the head below the hairline, which leaves a soft rounded edge. */
export function hairGeometry(style: HairStyle, q: Quality) {
  const g = new THREE.SphereGeometry(1, q.low ? 84 : q.seg >= 70 ? 150 : 104, q.low ? 64 : q.seg >= 70 ? 110 : 76), p = g.attributes.position as THREE.BufferAttribute;
  const { thick } = HAIRLINE[style];
  for (let i = 0; i < p.count; i++) {
    const x = -p.getZ(i), y = p.getY(i), z = p.getX(i), a = Math.abs(Math.atan2(x, z)); // seam moved to the back
    const at = hairlineAt(style, a), slope = (hairlineAt(style, a + 0.04) - hairlineAt(style, Math.max(0, a - 0.04))) / 0.08;
    const band = Math.sqrt(1 + slope * slope * 0.6); // keeps the lip equally wide where the hairline runs steeply
    const t = phase(y, at - 0.05 * band, at + 0.13 * band);
    const swell = ["bob", "long", "wavy"].includes(style) ? 0.035 * phase(-y, -0.1, 0.6) : ["short", "crop", "quiff"].includes(style) ? 0 : 0.012 * Math.sin(a * 5);
    const r = 0.455 + (thick + swell - 0.455) * Math.sqrt(t);
    p.setXYZ(i, x * r * 1.04, y * r, z * r);
  }
  g.computeVertexNormals(); return g;
}

export function bulbGeometry() {
  const c = new THREE.CatmullRomCurve3([[0.055, -0.15], [0.06, -0.1], [0.12, 0], [0.14, 0.09], [0.1, 0.19], [0.001, 0.225]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return new THREE.LatheGeometry(c.getPoints(30).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 32);
}
export const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "catmullrom", 0.3).getPoints(40).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), seg);

function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2, k = Math.max(0.001, Math.min(r, w / 2 - 0.0005, h / 2 - 0.0005));
  s.moveTo(x + k, y); s.lineTo(x + w - k, y); s.absarc(x + w - k, y + k, k, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - k); s.absarc(x + w - k, y + h - k, k, 0, Math.PI / 2, false);
  s.lineTo(x + k, y + h); s.absarc(x + k, y + h - k, k, Math.PI / 2, Math.PI, false); s.lineTo(x, y + k); s.absarc(x + k, y + k, k, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** Outline of a rounded rectangle as a thin 3D wire. Draw it progressively with `setDrawRange`. */
export function wire(w: number, h: number, r: number, low = false) {
  const n = Math.max(24, Math.round((w + h) * (low ? 40 : 70))), pts = roundRect(w, h, r).getSpacedPoints(n).slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), n, 0.0042, 6, true);
}
/** Solid rounded slab with bevelled edges, centred on the origin. */
export function slab(w: number, h: number, d: number, r: number, low = false) {
  const b = Math.min(d * 0.35, 0.014, w * 0.3, h * 0.3);
  const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * b, h - 2 * b, r - b), { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: low ? 2 : 4, curveSegments: low ? 6 : 12 });
  g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
export function phase(v: number, a: number, b: number) { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }

/** An open jacket that follows the torso. `open` is half the width of the front gap, `hem` how far it hangs below the waist. */
export function jacketGeometry(open: number, hem: number, q: Quality) {
  const pts = [...(hem ? [new THREE.Vector2(0.44, -hem), new THREE.Vector2(0.435, -hem * 0.4)] : []), ...profile(0.27, 0.9, 0.034, 30)], at = (s: number) => pts.map((p) => around(p, s * open));
  const rim = Array.from({ length: 30 }, (_, i) => around(new THREE.Vector2(pts[0].x, pts[0].y), open + (i / 29) * (Math.PI * 2 - 2 * open)));
  return { shell: new THREE.LatheGeometry(pts, q.seg, open, Math.PI * 2 - 2 * open), edgeL: tube(at(1), 0.016, 48), edgeR: tube(at(-1), 0.016, 48), rim: tube(rim, 0.016, 72) };
}
