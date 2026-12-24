import * as THREE from "three";
import { bell, clamp, mix, on, step, type P3, type Sculpt } from "./sculpt";

/** Head centre in the resting pose. The skull is about a quarter of the person's height. */
export const HEAD: P3 = [0, 1.8, 0.012];
export const EYE = { x: 0.09, y: 0.002, z: 0.146, r: 0.067 };
const LID = EYE.r * 1.075, OPEN: [number, number] = [0.0585, 0.0515], /** the lower lid sits closer than the upper one */ LOW = 0.86;
export type Face = { width: number; jaw: number; nose: number; cheek: number };

/** The sculpted skull, as one function: direction in, point out. Everything on the head is placed with it. */
export function skull(x: number, y: number, z: number, f: Face, smile = 0, eyes = true): P3 {
  const l = Math.hypot(x, y, z) || 1; const dx = x / l, dy = y / l, dz = z / l; let px = dx * 0.2 * f.width, py = dy * 0.25, pz = dz * 0.215;
  const low = clamp(-py / 0.25), up = clamp(py / 0.25), front = step(-0.02, 0.09, pz), sx = Math.sign(px) || 1, ax = Math.abs(px);
  py *= 1 - 0.075 * low - 0.03 * low * low; px *= 1 - f.jaw * 0.66 * low ** 1.6 + 0.045 * bell(low - 0.5, 0.3) * step(0, 0.2, low) + 0.05 * Math.sin(up * Math.PI); if (pz < 0) { pz *= 1 - 0.36 * low ** 1.3; pz *= 1.04; } else pz *= 1 - 0.1 * low ** 2;
  const puff = (cx: number, cy: number, s: number, k: number) => { const b = bell(Math.hypot(ax - cx, (py - cy) * 1.1), s) * k * front; px += sx * b * 0.55; pz += b * 0.8; };
  puff(0.108, -0.08 + smile * 0.018, 0.06, 0.017 * f.cheek + 0.013 * smile);
  { const b = bell(Math.hypot(px, py + 0.208), 0.055) * front; pz += b * 0.016; py -= b * 0.006; } // chin
  pz += bell(Math.hypot(px * 0.8, py + 0.128), 0.05) * 0.011 * front; // around the mouth
  pz -= bell(Math.hypot(px, (py + 0.168) * 1.6), 0.03) * 0.006 * front; // dip under the lip
  pz += bell(ax - 0.07, 0.06) * bell(py - 0.088, 0.03) * 0.006 * front; // brow
  if (eyes && pz > 0.03) { // the rim of each eye swells softly over the eyeball, the opening drops behind it
    const ex = ax - EYE.x, ey = py - EYE.y, rho = Math.hypot(ex / OPEN[0], ey / (ey < 0 ? OPEN[1] * LOW : OPEN[1])), rr = Math.max(rho, 1), d2 = (ex * ex + ey * ey) / (rr * rr), zl = EYE.z + Math.sqrt(Math.max(0, LID * LID - d2));
    if (rho < 1) pz = zl - 0.026 * step(1, 0.9, rho) - 0.0005; else if (rho < 2) { const near = 1 - step(1, 2, rho); pz += (zl - 0.0006 - pz) * near + 0.0035 * bell(rho - 1.3, 0.16) * (ey > 0 ? 1 : 0.45); }
  }
  { // nose: a short soft bridge, a round tip and two small wings
    const b = step(0.05, -0.05, py) * step(-0.083, -0.062, py), tip = bell(Math.hypot(px, (py + 0.052) * 1.05), 0.0255);
    if (front > 0) { pz += (b * bell(px, 0.018) * 0.017 + tip * 0.031) * f.nose + bell(Math.hypot(ax - 0.0215, py + 0.06), 0.0125) * 0.0135 * f.nose; }
  }
  return [px, py, pz];
}
/** The point of the face that is straight in front of (x, y). */
export function surface(x: number, y: number, f: Face, smile = 0): P3 {
  let a = x, b = y, p: P3 = [x, y, 0.2]; const c = 0.2; for (let i = 0; i < 14; i++) { p = skull(a, b, c, f, smile, false); a += (x - p[0]) * 0.9; b += (y - p[1]) * 0.9; } return p;
}
const put = (p: P3): P3 => [p[0] + HEAD[0], p[1] + HEAD[1], p[2] + HEAD[2]];

export function buildHead(s: Sculpt, f: Face, o: { lip: THREE.Color; brow: THREE.Color; lash: number }) {
  const dark = new THREE.Color("#1d1210"), lidC = new THREE.Color(0.95, 0.84, 0.81), shadow = new THREE.Color(0.6, 0.47, 0.44), H = on("head");
  // skull: more points towards the front, where the face is
  s.grid("skin", H, s.fine > 0.5 ? 180 : s.n(190, 40), s.fine > 0.5 ? 160 : s.n(170, 34), (u, v) => {
    const a = (u - 0.5) * 2, lon = (a - 0.2 * Math.sin(a * Math.PI) * 1.05) * Math.PI, vv = v + 0.05 * Math.sin(v * Math.PI * 2 - 0.35) * -1 * Math.sin(v * Math.PI), lat = clamp(vv) * Math.PI, x = Math.sin(lon) * Math.sin(lat), y = Math.cos(lat), z = Math.cos(lon) * Math.sin(lat);
    const p = skull(x, y, z, f), q = skull(x, y, z, f, 1), back = p[2] < 0, jaw = 0.017 * step(-0.125, -0.19, p[1]) * step(-0.02, 0.08, p[2]); return { p: put(p), smile: put(q), open: jaw ? put([p[0], p[1] - jaw, p[2] - jaw * 0.25]) : undefined, uv: back ? [p[0] > 0 ? 0.99 : 0.01, 0.01] : [p[0] / 0.5 + 0.5, p[1] / 0.6 + 0.5] };
  }, { flip: true });
  for (const k of [-1, 1]) {
    const E: P3 = [k * EYE.x, HEAD[1] + EYE.y, HEAD[2] + EYE.z], lid = k > 0 ? "lidL" as const : "lidR" as const;
    // rim of the opening
    const rim = s.n(56, 20); s.grid("skin", H, s.n(10, 5), rim, (u, v) => { const t = v * Math.PI * 2, r = 1.0, x = Math.cos(t) * OPEN[0] * r, y = Math.sin(t) * OPEN[1] * r * (Math.sin(t) < 0 ? LOW : 1), z = Math.sqrt(LID * LID - x * x - y * y), a = u * Math.PI * 2, n = new THREE.Vector3(x, y, z).normalize(), out = new THREE.Vector3(Math.cos(t), Math.sin(t), 0), R = 0.0038; return { p: [E[0] + x + (n.x * Math.sin(a) + out.x * Math.cos(a)) * R, E[1] + y + (n.y * Math.sin(a) + out.y * Math.cos(a)) * R, E[2] + z + n.z * Math.sin(a) * R - 0.0014], c: lidC }; }, { flip: true });
    // upper eyelid: a piece of a ball that turns down over the eye
    const edge = (x: number) => 0.6 - 0.13 * x * x, R = EYE.r * 1.035, LW = 1.12, LX = 1.4;
    s.grid("skin", on(lid), s.n(36, 12), s.n(26, 8), (u, v) => { const x = (u - 0.5) * 2 * LX, e = mix(edge(clamp(x / LW, -1.1, 1.1)), 2.75, v); return { p: [E[0] + Math.sin(x) * R * 1.02, E[1] + Math.cos(x) * Math.sin(e) * R, E[2] + Math.cos(x) * Math.cos(e) * R], c: lidC }; }, { loop: false });
    // lashes: one soft dark line that thickens towards the outer corner
    const L: P3[] = []; for (let i = 0; i <= 12; i++) { const x = (i / 12 - 0.5) * 2 * 1.0, e = edge(x / LW) - 0.015; L.push([E[0] + Math.sin(x) * R * 1.03, E[1] + Math.cos(x) * Math.sin(e) * R * 1.01, E[2] + Math.cos(x) * Math.cos(e) * R * 1.03]); }
    s.tube("gloss", on(lid), L, s.n(8, 5), s.n(34, 12), (v) => { const outer = k > 0 ? v : 1 - v; return { w: 0.0016 + 0.0032 * o.lash * step(0, 0.8, outer) * step(1, 0.93, outer), d: 0.0016 + 0.0026 * o.lash * Math.sin(outer * Math.PI), c: dark }; });
    if (o.lash > 0.8) for (let i = 0; i < 7; i++) { const x = k * (0.28 + i * 0.105), e = edge(x / LW) - 0.01, b: P3 = [E[0] + Math.sin(x) * R * 1.03, E[1] + Math.cos(x) * Math.sin(e) * R, E[2] + Math.cos(x) * Math.cos(e) * R * 1.03], n = 0.0085 + i * 0.0016; s.tube("gloss", on(lid), [b, [b[0] + k * n * 0.6, b[1] + n * 0.25, b[2] + n * 0.3], [b[0] + k * n * 1.05, b[1] + n * 0.85, b[2] + n * 0.25]], 5, 6, (v) => ({ w: 0.0017 * (1 - v * 0.85), d: 0.0014 * (1 - v * 0.8), c: dark })); }
    // eyeball
    s.grid("eye", H, s.n(40, 14), s.n(28, 10), (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, x = Math.cos(a) * Math.sin(b), y = Math.sin(a) * Math.sin(b), z = Math.cos(b); return { p: [E[0] + x * EYE.r, E[1] + y * EYE.r, E[2] + z * EYE.r], uv: [x * 0.5 + 0.5, y * 0.5 + 0.5], c: z < 0 ? dark : new THREE.Color(1, 1, 1).lerp(shadow, 0.75 * step(0.12, 0.62, y) + 0.2 * step(-0.35, -0.7, y)) }; }, { flip: true });
    // eyebrow: two layers of soft hair, thick near the nose and thin at the end
    const B = k > 0 ? "browL" as const : "browR" as const; for (const [dy, w, off] of [[0, 0.0082, 0.0028], [0.002, 0.0056, 0.0046]] as const) {
      const pts: P3[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8, x = mix(0.036, 0.142, t), y = 0.0925 + dy + 0.0145 * Math.sin(t * Math.PI * 0.8) - 0.016 * t * t, p = surface(x, y, f); pts.push(put([k * p[0], p[1], p[2] + off])); }
      s.tube("hair", on(B), pts, s.n(14, 7), s.n(26, 10), (v) => ({ w: w * step(-0.12, 0.2, v) * (1 - 0.75 * v ** 1.5), d: 0.0034 * (1 - v * 0.5), c: o.brow }), { side: () => new THREE.Vector3(0, 1, 0), tile: [2, 1] });
    }
    if (s.fine > 0.55) for (let i = 0; i < 26; i++) { const t = i / 25, x = mix(0.034, 0.138, t), y = 0.0925 + 0.0145 * Math.sin(t * Math.PI * 0.8) - 0.016 * t * t, h = 0.0074 * (1 - 0.6 * t), a = (dx: number, dy: number, off: number): P3 => { const p = surface(x + dx, y + dy, f); return put([k * p[0], p[1], p[2] + off]); }; s.tube("hair", on(B), [a(0, -h, 0.0035), a(0.006, 0, 0.0068), a(0.0125 + t * 0.004, h * 0.75 - t * 0.004, 0.0045)], 5, 6, (v) => ({ w: 0.0019 * (1 - v * 0.8), d: 0.0014, c: o.brow.clone().multiplyScalar(0.85 + (i % 3) * 0.2) }), { tile: [1, 1] }); }
    buildEar(s, k, f);
  }
  // mouth: two lips that follow the face, with teeth and a dark inside that only show when it opens
  const Y = -0.124, W = 0.047, lipAt = (t: number, up: boolean, sm: number, op: number, ro = 0): P3 => { const w = W * (1 + 0.24 * sm - 0.1 * op - 0.42 * ro), x = t * w, y = Y + (0.005 + sm * 0.0135) * t * t + (up ? op * 0.005 * (1 - t * t) + ro * 0.0045 * (1 - t * t) : -op * 0.03 * (1 - t ** 4) - ro * 0.009 * (1 - t * t)), p = surface(x, y, f, sm); return [p[0], p[1], p[2] + ro * 0.0075 * (1 - 0.5 * t * t)]; };
  for (const up of [true, false]) { const n = s.n(34, 14), m = s.n(12, 6); s.grid("skin", H, m, n, (u, v) => {
    const t = (v - 0.5) * 2, a = u * Math.PI * 2, edge = (1 - Math.abs(t) ** 2.6), bow = up ? 1 - 0.28 * bell(t, 0.13) + 0.12 * bell(Math.abs(t) - 0.26, 0.15) : 1.12, h = (0.0012 + 0.0062 * edge) * bow, d = 0.0016 + 0.0062 * edge, cy = (up ? 1 : -1) * h * 0.86;
    const g = (sm: number, op: number, ro = 0): P3 => { const p = lipAt(t, up, sm, op, ro), thin = 1 - 0.2 * sm; return put([p[0], p[1] + cy * thin + Math.sin(a) * h * thin, p[2] - 0.001 + Math.cos(a) * d]); }; return { p: g(0, 0), smile: g(1, 0), open: g(0, 1), round: g(0, 0, 1), c: o.lip };
  }, { flip: true }); }
  const crease = new THREE.Color("#5a2420"); s.grid("skin", H, 6, s.n(30, 12), (u, v) => { const t = (v - 0.5) * 2.06, a = u * Math.PI * 2, r = 0.0011 + 0.0007 * (1 - t * t), g = (sm: number, op: number, ro = 0): P3 => { const p = lipAt(t, true, sm, op, ro); return put([p[0], p[1] + Math.sin(a) * r, p[2] + 0.0036 * (1 - t ** 4) + Math.cos(a) * r]); }; return { p: g(0, 0), smile: g(1, 0), open: g(0, 1), round: g(0, 0, 1), c: crease }; }, { flip: true });
  const inside = (z: number, a: number, b: number, c: THREE.Color) => s.grid("skin", H, s.n(20, 8), 5, (u, v) => { const t = (u - 0.5) * 1.9, g = (sm: number, op: number, ro = 0): P3 => { const p = lipAt(t, true, sm, op, ro), q = lipAt(t, false, sm, op, ro), k = mix(a, b, v); return put([p[0], mix(p[1], q[1], k), Math.max(p[2], q[2]) + z]); }; return { p: g(0, 0), smile: g(1, 0), open: g(0, 1), round: g(0, 0, 1), c }; }, { loop: false, flip: true });
  inside(0.0008, 0, 1, new THREE.Color("#4a1512")); inside(0.0018, 0, 0.36, new THREE.Color("#ffffff"));
}

/** A big ear: a raised outer rim, a hollow inside, a soft lobe and the small flap in front. */
function buildEar(s: Sculpt, k: number, f: Face) {
  const base = new THREE.Vector3(k * 0.192 * f.width, HEAD[1] - 0.012, HEAD[2] - 0.012), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.08, k * 0.44, k * -0.12)), q = new THREE.Vector3(), warm = new THREE.Color(1, 0.7, 0.62), pale = new THREE.Color(1, 0.93, 0.9), c = new THREE.Color();
  // built facing +z with x pointing away from the head
  s.grid("skin", on("head"), s.n(96, 18), s.n(56, 12), (u, v) => {
    const a = u * Math.PI * 2, side = v < 0.62, r = side ? v / 0.62 : 1 - (v - 0.62) / 0.38, rr = Math.sin((Math.min(1, r) * Math.PI) / 2), up = Math.sin(a), out = Math.cos(a);
    const X = 0.047 + out * (0.053 + 0.012 * step(-0.2, 0.9, up)) * rr, Y = up * (0.083 - 0.006 * (up < 0 ? 1 : 0)) * rr, lobe = step(0, -1, up);
    const rim = bell(r - 0.84, 0.13) * 0.0135 * (1 - lobe * 0.7) * step(-1.1, 0.1, out + Math.abs(up) * 0.8), fold = bell(r - 0.52, 0.12) * 0.0065 * step(-0.35, 0.5, out) * (1 - lobe), hollow = bell(r, 0.36) * 0.014, flap = bell(Math.hypot(X - 0.016, Y + 0.006), 0.016) * 0.016;
    const Z = side ? 0.004 + rim + fold - hollow + flap : -0.012 * Math.sin(Math.acos(clamp(r))) - 0.002 + 0.006 * r;
    q.set(X * k * 0.74, Y * 0.76, Z * 0.8).applyMatrix4(m).add(base); c.copy(pale).lerp(warm, side ? clamp(hollow * 60 + bell(r - 0.68, 0.09) * 0.8) : 0.25); return { p: [q.x, q.y, q.z], c: c.clone() };
  }, { flip: k > 0 });
}
