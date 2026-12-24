import * as THREE from "three";

/** Small maths used by every sculpted part. */
export type P3 = [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const bell = (d: number, s: number) => Math.exp(-(d * d) / (s * s));
/** Reads a list of [position, value] pairs with soft steps between them. */
export const curve = (keys: [number, number][], t: number) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const k = (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]); return mix(keys[i - 1][1], keys[i][1], k * k * (3 - 2 * k)); } return keys[keys.length - 1][1]; };
/** The same random numbers every time, so a person always looks the same. */
export const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const BONES = ["root", "hips", "spine", "chest", "neck", "head", "lidL", "lidR", "browL", "browR", "armL", "foreL", "handL", "armR", "foreR", "handR", "legL", "shinL", "footL", "toeL", "legR", "shinR", "footR", "toeR", "bun", "lockL", "lockR", "hem", "bag", "carry"] as const;
export type Bone = (typeof BONES)[number];
export type Bind = (p: P3) => [Bone, number][];
export const on = (b: Bone): Bind => () => [[b, 1]];
export type Slot = "skin" | "cloth" | "hair" | "gloss" | "eye";
/** One point of a sculpted surface: where it is, its colour, its place on the texture, and where it goes when smiling or speaking. */
export type Vert = { p: P3; c?: THREE.Color; uv?: [number, number]; smile?: P3; open?: P3; round?: P3 };
const WHITE = new THREE.Color(1, 1, 1), PLAIN: [number, number] = [0.01, 0.01];

type Heap = { pos: number[]; nor: number[]; uv: number[]; col: number[]; si: number[]; sw: number[]; m1: number[]; m2: number[]; m3: number[]; idx: number[] };
/** Collects every surface of one person into a few meshes that share one skeleton. */
export class Sculpt {
  private heaps = new Map<Slot, Heap>();
  constructor(public fine: number) {}
  n(v: number, least = 5) { return Math.max(least, Math.round(v * this.fine)); }
  /** A surface from a grid of nu by nv points. `loop` closes it around u. */
  grid(slot: Slot, bind: Bind, nu: number, nv: number, at: (u: number, v: number) => Vert, { loop = true, flip = false }: { loop?: boolean; flip?: boolean } = {}) {
    const h = this.heaps.get(slot) ?? { pos: [], nor: [], uv: [], col: [], si: [], sw: [], m1: [], m2: [], m3: [], idx: [] }; this.heaps.set(slot, h);
    const first = h.pos.length / 3, W = nu + 1, pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = at(i / nu, j / nv), c = s.c ?? WHITE; pos.push(...s.p); h.col.push(c.r, c.g, c.b); h.uv.push(...(s.uv ?? PLAIN));
      const b = bind(s.p).filter((x) => x[1] > 0.001).sort((a, z) => z[1] - a[1]).slice(0, 4), sum = b.reduce((n, x) => n + x[1], 0); for (let k = 0; k < 4; k++) { h.si.push(b[k] ? BONES.indexOf(b[k][0]) : 0); h.sw.push(b[k] ? b[k][1] / sum : 0); }
      const a = s.smile, o = s.open, w = s.round; h.m3.push(w ? w[0] - s.p[0] : 0, w ? w[1] - s.p[1] : 0, w ? w[2] - s.p[2] : 0); h.m1.push(a ? a[0] - s.p[0] : 0, a ? a[1] - s.p[1] : 0, a ? a[2] - s.p[2] : 0); h.m2.push(o ? o[0] - s.p[0] : 0, o ? o[1] - s.p[1] : 0, o ? o[2] - s.p[2] : 0);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal.array as Float32Array; g.dispose();
    const join = (a: number, b: number) => { const x = N[a * 3] + N[b * 3], y = N[a * 3 + 1] + N[b * 3 + 1], z = N[a * 3 + 2] + N[b * 3 + 2], l = Math.hypot(x, y, z) || 1; for (const k of [a, b]) { N[k * 3] = x / l; N[k * 3 + 1] = y / l; N[k * 3 + 2] = z / l; } };
    if (loop) for (let j = 0; j <= nv; j++) join(j * W, j * W + nu);
    for (const j of [0, nv]) { const a = j * W * 3, m = (j * W + (nu >> 1)) * 3; if (Math.hypot(pos[a] - pos[m], pos[a + 1] - pos[m + 1], pos[a + 2] - pos[m + 2]) < 1e-5) { let x = 0, y = 0, z = 0; for (let i = 0; i <= nu; i++) { const k = (j * W + i) * 3; x += N[k]; y += N[k + 1]; z += N[k + 2]; } const l = Math.hypot(x, y, z) || 1; for (let i = 0; i <= nu; i++) { const k = (j * W + i) * 3; N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l; } } }
    for (const v of pos) h.pos.push(v); for (const v of N) h.nor.push(v); for (const v of idx) h.idx.push(v + first); return this;
  }
  /** A tube along a path. `shape` gives half width, half depth and an optional push in or out at every point; closed ends unless `open`. */
  tube(slot: Slot, bind: Bind, path: P3[], nu: number, nv: number, shape: (v: number, a: number) => { w: number; d: number; push?: number; c?: THREE.Color }, o: { open?: boolean; side?: (v: number, p: THREE.Vector3) => THREE.Vector3; tile?: [number, number]; tension?: number } = {}) {
    const cv = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, "catmullrom", o.tension ?? 0.5), rows: { p: THREE.Vector3; x: THREE.Vector3; z: THREE.Vector3 }[] = []; let x = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) { const v = j / nv, p = cv.getPoint(v), t = cv.getTangent(v); if (o.side) x = o.side(v, p).clone(); else if (!j) x = Math.abs(t.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1); x = x.clone().addScaledVector(t, -x.dot(t)).normalize(); rows.push({ p, x, z: new THREE.Vector3().crossVectors(t, x) }); }
    const T = o.tile ?? [1, 1];
    return this.grid(slot, bind, nu, nv, (u, v) => {
      const r = rows[Math.round(v * nv)], a = u * Math.PI * 2, s = shape(v, a), end = !o.open && (v === 0 || v === 1) ? 0 : 1, k = end, c = Math.cos(a) * (s.w + (s.push ?? 0)) * k, d = Math.sin(a) * (s.d + (s.push ?? 0)) * k;
      return { p: [r.p.x + r.x.x * c + r.z.x * d, r.p.y + r.x.y * c + r.z.y * d, r.p.z + r.x.z * c + r.z.z * d], c: s.c, uv: slot === "skin" ? PLAIN : [u * T[0], v * T[1]] };
    }, { flip: false });
  }
  /** A stretched ball. */
  ball(slot: Slot, bind: Bind, at: P3, r: P3, c?: THREE.Color, turn: P3 = [0, 0, 0], nu = 20, nv = 14) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)), q = new THREE.Vector3();
    return this.grid(slot, bind, this.n(nu, 8), this.n(nv, 6), (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI; q.set(Math.cos(a) * Math.sin(b) * r[0], Math.cos(b) * r[1], Math.sin(a) * Math.sin(b) * r[2]).applyMatrix4(m); return { p: [at[0] + q.x, at[1] + q.y, at[2] + q.z], c, uv: slot === "skin" ? PLAIN : [u, v] }; });
  }
  /** A block with round edges. */
  block(slot: Slot, bind: Bind, at: P3, size: P3, round: number, c?: THREE.Color, turn: P3 = [0, 0, 0], n = 24) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)), q = new THREE.Vector3(), h = size.map((s) => s / 2 - round), e = 0.16, pw = (v: number) => Math.sign(v) * Math.abs(v) ** e;
    return this.grid(slot, bind, this.n(n * 2, 12), this.n(n, 8), (u, v) => {
      const a = u * Math.PI * 2, b = v * Math.PI, dx = Math.cos(a) * Math.sin(b), dy = Math.cos(b), dz = Math.sin(a) * Math.sin(b), l = 1 / Math.max(Math.abs(pw(dx)), Math.abs(pw(dy)), Math.abs(pw(dz)), 1e-6);
      q.set(clamp(pw(dx) * l * 1.25, -1, 1) * h[0] + dx * round, clamp(pw(dy) * l * 1.25, -1, 1) * h[1] + dy * round, clamp(pw(dz) * l * 1.25, -1, 1) * h[2] + dz * round).applyMatrix4(m);
      return { p: [at[0] + q.x, at[1] + q.y, at[2] + q.z], c, uv: [u, v] };
    });
  }
  done() {
    const out = new Map<Slot, THREE.BufferGeometry>();
    for (const [k, h] of this.heaps) {
      const g = new THREE.BufferGeometry(), f = (n: string, a: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); f("position", h.pos, 3); f("normal", h.nor, 3); f("uv", h.uv, 2); f("color", h.col, 3); f("skinWeight", h.sw, 4); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(h.si, 4)); g.setIndex(h.idx);
      if (h.m1.some((v) => v)) { g.morphAttributes.position = [new THREE.Float32BufferAttribute(h.m1, 3), new THREE.Float32BufferAttribute(h.m2, 3), new THREE.Float32BufferAttribute(h.m3, 3)]; g.morphTargetsRelative = true; } out.set(k, g);
    } this.heaps.clear(); return out;
  }
}
