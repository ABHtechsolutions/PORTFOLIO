import * as THREE from "three";
import { bell, clamp, curve, mix, on, step, type Bind, type Bone, type P3, type Sculpt } from "./sculpt";

/** Joints in the resting pose, in metres-like units. x is mirrored for the other side. */
export const J = { hips: 0.9, spine: 1.0, chest: 1.17, neck: 1.42, head: 1.575, leg: [0.072, 0.87, 0] as P3, shin: [0.076, 0.485, 0.008] as P3, foot: [0.08, 0.108, -0.012] as P3, toe: [0.084, 0.03, 0.128] as P3, arm: [0.142, 1.348, -0.004] as P3, fore: [0.196, 1.095, -0.014] as P3, hand: [0.222, 0.862, 0.012] as P3 };
const C = (c: string, k = 1) => new THREE.Color(c).multiplyScalar(k);

/** Which bones move a point of the shirt, the trunk or the trousers. */
export const trunk: Bind = ([x, y]) => { if (y < 0.88) { const k = 0.5 * step(0.88, 0.79, y), l = step(-0.08, 0.08, x); return [["hips", 1 - k], ["legL", k * l], ["legR", k * (1 - l)]]; } const a = step(0.86, 0.99, y), b = step(1.03, 1.2, y), c = step(1.4, 1.47, y); return [["hips", 1 - a], ["spine", a * (1 - b)], ["chest", b * (1 - c)], ["neck", c]]; };
export const armBind = (k: number): Bind => { const S = k > 0 ? "L" : "R"; return ([x, y]) => { const e = step(J.fore[1] + 0.07, J.fore[1] - 0.07, y), h = step(J.hand[1] + 0.03, J.hand[1] - 0.012, y), s = step(0.105, 0.15, Math.abs(x)); return [["chest", (1 - s) * (1 - e)], [`arm${S}` as Bone, s * (1 - e)], [`fore${S}` as Bone, e * (1 - h)], [`hand${S}` as Bone, h]]; }; };
const legBind = (k: number): Bind => { const S = k > 0 ? "L" : "R"; return ([, y]) => { const t = step(0.93, 0.8, y), n = step(J.shin[1] + 0.055, J.shin[1] - 0.055, y), f = step(0.115, 0.07, y); return [["hips", 1 - t], [`leg${S}` as Bone, t * (1 - n)], [`shin${S}` as Bone, n * (1 - f)], [`foot${S}` as Bone, f]]; }; };
const footBind = (k: number): Bind => { const S = k > 0 ? "L" : "R"; return ([, , z]) => { const t = step(0.1, 0.155, z); return [[`foot${S}` as Bone, 1 - t], [`toe${S}` as Bone, t]]; }; };
/** Cloth folds: soft ridges that wander, sharper on top than in the valleys. */
export const fold = (x: number) => { const s = Math.sin(x); return s > 0 ? s ** 1.6 : -0.55 * (-s) ** 0.8; };
export const shade = (c: THREE.Color, push: number, k = 26) => c.clone().multiplyScalar(clamp(1 + push * k, 0.62, 1.12));

export type Outfit = { /** a pullover: no buttons, no collar, ribbed ends */ knit?: boolean;  shirt: string; stripe: string; apron: string; trim: string; trousers: string; shoe: string; sole: string; lace: string; sock: string; sleeve?: string; hoops?: string; long?: boolean };
/** Widths and depths of the clothed trunk, used by everything worn on top of the shirt. `t` is the angle from the front, positive towards the person's left. */
const TW: [number, number][] = [[0.6, 0.176], [0.79, 0.16], [0.92, 0.15], [1.02, 0.142], [1.17, 0.15], [1.3, 0.153], [1.355, 0.141], [1.4, 0.1], [1.43, 0.07]], TD: [number, number][] = [[0.6, 0.146], [0.79, 0.124], [0.92, 0.114], [1.02, 0.106], [1.17, 0.114], [1.3, 0.101], [1.366, 0.084], [1.43, 0.06]];
export const onBody = (y: number, t: number, lift = 0): P3 => { const c = Math.sin(t), z = Math.cos(t), e = 0.86; return [Math.sign(c) * Math.abs(c) ** e * (curve(TW, y) + lift), y, Math.sign(z) * Math.abs(z) ** e * (curve(TD, y) + lift) - 0.006 + 0.004 * z]; };
/** Below the hips a coat is carried by the thighs, so it never cuts through them. */
export const skirt: Bind = (p) => { if (p[1] > 0.92) return trunk(p); const k = step(0.92, 0.7, p[1]), l = step(-0.11, 0.11, p[0]); return [["hips", 1 - k], ["legL", k * 0.86 * l], ["legR", k * 0.86 * (1 - l)], ["hem", k * 0.14]]; };

export function buildNeck(s: Sculpt) {
  s.tube("skin", ([, y]) => { const a = step(1.4, 1.46, y), b = step(1.52, 1.6, y); return [["chest", 1 - a], ["neck", a * (1 - b)], ["head", b]]; }, [[0, 1.34, -0.014], [0, 1.43, -0.012], [0, 1.52, -0.004], [0, 1.64, 0.004]], s.n(40, 12), s.n(26, 8), (v, a) => ({ w: curve([[0, 0.1], [0.24, 0.066], [0.55, 0.053], [1, 0.058]], v), d: curve([[0, 0.068], [0.3, 0.056], [0.6, 0.052], [1, 0.058]], v), push: 0.0028 * bell(Math.sin(a) * -1 - 0.55, 0.3) * bell(v - 0.45, 0.3), c: new THREE.Color(1, 0.93, 0.9).multiplyScalar(mix(1, 0.86, v)) }), { side: () => new THREE.Vector3(1, 0, 0), open: true });
}

/** A hand with a palm, a thumb and four separate, slightly curled fingers. */
export function buildHand(s: Sculpt, k: number, curl = 0.42, nail?: THREE.Color) {
  const B = on(k > 0 ? "handL" : "handR"), w = new THREE.Vector3(...J.hand).multiply(new THREE.Vector3(k, 1, 1)), warm = new THREE.Color(1, 0.9, 0.86);
  // local frame: y down the hand, x towards the front (thumb side), z out from the body
  const X = new THREE.Vector3(0, 0.06, 1).normalize(), D = new THREE.Vector3(k * 0.08, -1, 0.09).normalize(), Z = new THREE.Vector3().crossVectors(X, D).multiplyScalar(-k).normalize(), at = (x: number, y: number, z: number): P3 => { const p = w.clone().addScaledVector(X, x).addScaledVector(D, y).addScaledVector(Z, z); return [p.x, p.y, p.z]; };
  s.tube("skin", B, [at(0, -0.009, 0), at(0, 0.012, 0.001), at(0.002, 0.045, 0.003), at(0.001, 0.078, 0.001), at(0, 0.092, -0.001)], s.n(26, 10), s.n(18, 7), (v) => ({ w: curve([[0, 0.0185], [0.3, 0.024], [0.62, 0.0335], [0.86, 0.033], [1, 0.024]], v), d: curve([[0, 0.0165], [0.4, 0.0165], [0.8, 0.0135], [1, 0.009]], v), c: new THREE.Color(1, 0.97, 0.95) }), { side: () => X.clone() });
  const L = [0.052, 0.06, 0.057, 0.044];
  for (let i = 0; i < 4; i++) {
    const x = 0.0245 - i * 0.0163, len = L[i], c = curl * (0.8 + i * 0.16), pts: P3[] = [at(x, 0.066, 0)], q = [x, 0.078, 0]; let a = 0.06; for (const part of [0.42, 0.32, 0.26]) { a += c * 0.62; q[1] += Math.cos(a) * len * part; q[2] -= Math.sin(a) * len * part; q[0] += (0.0245 - i * 0.0163) * 0.02; pts.push(at(q[0], q[1], q[2])); }
    s.tube("skin", B, pts, s.n(14, 7), s.n(22, 8), (v) => { const r = (0.0092 - i * 0.0004) * (1 - 0.18 * v) * Math.sqrt(1 - clamp((v - 0.9) / 0.1) ** 2 * 0.86) * (1 + 0.06 * bell(v - 0.45, 0.08) + 0.05 * bell(v - 0.72, 0.07)); return { w: r, d: r * 0.95, c: new THREE.Color(1, 0.97, 0.95).lerp(warm, step(0.6, 1, v) + 0.6 * bell(v - 0.45, 0.07)) }; });
    if (nail) { const p = pts[3], o = pts[2], d = new THREE.Vector3(p[0] - o[0], p[1] - o[1], p[2] - o[2]).normalize(), n = Z.clone().addScaledVector(d, -Z.dot(d)).normalize(), e = new THREE.Vector3(...p).addScaledVector(d, -0.0045).addScaledVector(n, 0.0058); s.ball("skin", B, [e.x, e.y, e.z], [0.0044, 0.006, 0.0044], nail, [0, 0, 0], 10, 8); }
  }
  s.tube("skin", B, [at(0.016, 0.014, -0.002), at(0.036, 0.036, -0.008), at(0.043, 0.058, -0.014), at(0.041, 0.08, -0.02)], s.n(14, 7), s.n(20, 8), (v) => { const r = curve([[0, 0.012], [0.4, 0.0118], [0.75, 0.0098], [1, 0.0062]], v); return { w: r, d: r, c: new THREE.Color(1, 0.97, 0.95).lerp(warm, step(0.6, 1, v)) }; });
}

/** `covered`: under a long sleeve the arm is slimmer, so a bent wrist never shows through the cuff. */
export function buildArm(s: Sculpt, k: number, covered = false) {
  const m = (p: P3): P3 => [p[0] * k, p[1], p[2]];
  s.tube("skin", armBind(k), [m([0.182, 1.16, -0.012]), m(J.fore), m([0.21, 0.98, -0.004]), m(J.hand), m([0.223, 0.852, 0.013])], s.n(26, 10), s.n(30, 10), (v) => ({ w: curve(covered ? [[0, 0.02], [0.8, 0.014], [0.95, 0.0125], [1, 0.0125]] : [[0, 0.028], [0.28, 0.027], [0.5, 0.0275], [0.95, 0.0182], [1, 0.0182]], v), d: curve(covered ? [[0, 0.02], [0.8, 0.014], [0.95, 0.012], [1, 0.012]] : [[0, 0.028], [0.28, 0.0265], [0.5, 0.026], [0.95, 0.0165], [1, 0.0165]], v), c: new THREE.Color(1, 0.97, 0.95).lerp(new THREE.Color(1, 0.86, 0.8), bell(v - 0.24, 0.07) * 0.5) }), { side: () => new THREE.Vector3(0, 0, 1), open: true });
}

/** The oversized shirt: a loose trunk, wide sleeves rolled above the wrist, a collar, a button band, seams and a pocket. */
export function buildShirt(s: Sculpt, o: Outfit) {
  const base = C(o.shirt), arm = C(o.sleeve ?? o.shirt), hoop = o.hoops ? C(o.hoops) : null, Y0 = 0.79, Y1 = 1.432; const line = (x: number) => (Math.abs(((x / 0.0125) % 1 + 1) % 1 - 0.5) > 0.34 ? 1 : 0), stripe = C(o.stripe);
  const W: [number, number][] = [[0, 0.158], [0.2, 0.149], [0.36, 0.14], [0.6, 0.148], [0.8, 0.151], [0.88, 0.139], [0.95, 0.098], [1, 0.064]], D: [number, number][] = [[0, 0.122], [0.2, 0.113], [0.36, 0.104], [0.6, 0.112], [0.8, 0.099], [0.9, 0.082], [1, 0.057]];
  const body = (u: number, v: number, lift = 0): P3 => {
    const a = u * Math.PI * 2, y = mix(Y0, Y1, v), w = curve(W, v), d = curve(D, v), c = Math.cos(a), si = Math.sin(a), e = 0.86, cx = Math.sign(c) * Math.abs(c) ** e, cz = Math.sign(si) * Math.abs(si) ** e;
    const hang = step(0.75, 0, v), ripple = 0.0085 * hang * fold(a * 7 + Math.sin(a * 2) * 1.3 + v * 2.4), gather = 0.0052 * bell(v - 0.33, 0.13) * fold(v * 74 + Math.sin(a * 3 + 1) * 2.6), pull = 0.0052 * bell(v - 0.78, 0.13) * fold(Math.abs(c) * 11 + v * 26 + si * 2) * step(0.25, 0.8, Math.abs(c)); const push = ripple + gather + pull + lift;
    const dip = 0.03 * Math.abs(c) * step(0.12, 0, v); return [cx * (w + push), y + dip - 0.012 * si * step(0.86, 1, v) * 2, cz * (d + push) - 0.006];
  };
  s.grid("cloth", trunk, s.n(180, 40), s.n(120, 28), (u, v) => { const p = body(u, v), r = Math.hypot(p[0] / curve(W, v), p[2] / curve(D, v)); const c = hoop && (p[1] * 13.5) % 1 < 0.42 ? hoop.clone() : base.clone().lerp(stripe, line(Math.atan2(p[2], p[0]) * 0.135) * 0.28); return { p, c: shade(c, (r - 1) * 0.11, 14).multiplyScalar(mix(0.86, 1, step(0, 0.05, v))), uv: [u * 7, v * 5] }; }, { flip: true });
  // hem, turned over
  s.grid("cloth", trunk, s.n(8, 5), s.n(150, 36), (u, v) => { const p = body(v, 0.004), a = u * Math.PI * 2, n = new THREE.Vector3(p[0], 0, p[2]).normalize(), r = 0.0036; return { p: [p[0] + n.x * Math.cos(a) * r, p[1] + Math.sin(a) * r * 2, p[2] + n.z * Math.cos(a) * r], c: base.clone().multiplyScalar(0.95), uv: [u, v * 20] }; });
  // button band down the front
  if (!o.knit) {
  const F = (y: number, x: number, lift: number): P3 => { const v = (y - Y0) / (Y1 - Y0), a = Math.acos(clamp(x / (curve(W, v) + 0.001), -1, 1)), p = body(a / (Math.PI * 2), v, lift); return [x, p[1], p[2]]; };
  s.grid("cloth", trunk, s.n(12, 6), s.n(90, 24), (u, v) => { const y = mix(0.795, 1.405, v), t = u * 2 - 1, p = F(y, t * 0.0165, 0.0055 * (1 - Math.abs(t) ** 6)); return { p, c: base.clone().multiplyScalar(Math.abs(Math.abs(t) - 0.68) < 0.12 ? 0.86 : 1.02), uv: [u * 0.4, v * 6] }; }, { loop: false });
  for (let i = 0; i < 2; i++) { const p = F(1.375 - i * 0.052, 0, 0.0075); button(s, trunk, p, 0.0072, C("#f7f1e6")); }
  }
  // sleeves
  for (const k of [-1, 1]) {
    const m = (p: P3): P3 => [p[0] * k, p[1], p[2]], B = armBind(k), path = [m([0.092, 1.352, -0.006]), m([0.142, 1.321, -0.006]), m([0.172, 1.22, -0.01]), m([0.196, 1.1, -0.013]), m([0.206, 1.005, -0.004])];
    s.tube("cloth", B, path, s.n(70, 18), s.n(80, 20), (v, a) => {
      const w = curve([[0, 0.035], [0.16, 0.049], [0.45, 0.055], [0.75, 0.058], [o.long ? 0.86 : 0.93, 0.056], [1, o.long ? 0.034 : 0.05]], v), elbow = bell(v - 0.72, 0.16), top = bell(v - 0.2, 0.12), low = step(0.8, 0.96, v), A = a * k;
      const push = 0.0072 * elbow * (0.6 + 0.4 * Math.sin(A + 0.5)) * fold(v * 46 + 3 * Math.sin(A + 0.6) + 0.7 * Math.sin(A * 2 + v * 11)) + 0.004 * top * fold(v * 46 - 3 * Math.cos(A)) + 0.0042 * low * fold(v * 95 + Math.sin(A * 2) * 1.4) + 0.0022 * fold(A * 3 + v * 9); return { w, d: w * 0.96, push, c: shade((hoop && (v * 6) % 1 < 0.42 ? hoop.clone() : arm.clone().lerp(stripe, o.sleeve ? 0 : line(a * 0.055) * 0.28)), push, 22) };
    }, { side: () => new THREE.Vector3(0, 0, 1), open: true, tile: [2.4, 3] });
    if (o.long) { // the sleeve goes on to the wrist, with a flat cuff
      s.tube("cloth", B, [m([0.202, 1.05, -0.008]), m([0.21, 0.98, -0.004]), m([0.219, 0.9, 0.006]), m([0.2225, 0.866, 0.011])], s.n(44, 14), s.n(40, 12), (v, a) => { const w = curve([[0, 0.04], [0.15, 0.053], [0.45, 0.044], [0.75, 0.035], [0.8, 0.0315], [0.82, 0.0335], [1, 0.0325]], v), push = v < 0.78 ? 0.005 * (0.55 + 0.45 * Math.sin(a * k + 1.2)) * fold(v * 27 + Math.sin(a * k + 0.8) * 3.1 + Math.sin(a * 2 + v * 7) * 0.8) : 0; return { w, d: w * 0.95, push, c: shade(hoop && (v * 4) % 1 < 0.42 ? hoop : arm, push, 24).multiplyScalar(v > 0.8 ? 0.9 : 1) }; }, { side: () => new THREE.Vector3(0, 0, 1), open: true, tile: [2, 2] });
      ribs(s, B, [m([0.2182, 0.905, 0.0052]), m([0.2222, 0.862, 0.0112])], 0.0345, 26, (hoop ?? arm).clone().multiplyScalar(0.93), () => new THREE.Vector3(0, 0, 1));
    } else {
    // rolled cuff: two turns
    for (const [at, r, t] of [[1.012, 0.0505, 0.0105], [0.993, 0.0515, 0.0115]] as const) { const c: P3 = [k * mix(0.206, 0.198, (at - 1) * 10), at, -0.004]; s.grid("cloth", B, s.n(12, 6), s.n(56, 16), (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, rr = r + 0.0016 * Math.sin(b * 5 + at * 90) + Math.cos(a) * 0.0055; return { p: [c[0] + Math.cos(b) * rr, c[1] + Math.sin(a) * t + 0.003 * Math.sin(b * 2 + at * 50) + Math.cos(b) * k * 0.004, c[2] + Math.sin(b) * rr], c: arm.clone().multiplyScalar(0.97 + 0.05 * Math.sin(a)), uv: [u * 0.5, v * 3] }; }, { flip: false }); }
    s.grid("cloth", B, s.n(40, 12), 3, (u, v) => { const b = u * Math.PI * 2, rr = mix(0.05, 0.02, v); return { p: [k * 0.206 + Math.cos(b) * rr, 0.99 + v * 0.02, -0.004 + Math.sin(b) * rr], c: arm.clone().multiplyScalar(0.45) }; });
    }
    // the seam where the sleeve is sewn on
    seam(s, armBind(k), Array.from({ length: 13 }, (_, i): P3 => { const a = (i / 12) * Math.PI * 1.25 - 0.3; return [k * (0.128 + 0.004 * Math.cos(a)), 1.323 + Math.sin(a) * 0.049 - (i > 9 ? 0.01 : 0), -0.006 + Math.cos(a) * 0.054]; }), arm.clone().multiplyScalar(0.8));
  }
  if (o.knit) return;
  // collar: a stand and two soft points
  s.grid("cloth", (p) => (p[1] > 1.43 ? [["chest", 0.7], ["neck", 0.3]] : [["chest", 1]]), s.n(120, 26), s.n(34, 10), (u, v) => {
    // the stand closes in front; the flap opens from there into two points. `t` runs down the stand's height, over a round fold and down the flap.
    const up = v < 0.36, t = up ? v / 0.36 : clamp((v - 0.5) / 0.5), turn = clamp((v - 0.36) / 0.14), gap = mix(-0.004, 0.105, t * (up ? 0 : 1)), a = (0.5 + gap + u * (2 - 2 * gap)) * Math.PI, front = Math.max(0, Math.sin(a)), frontness = step(0.35, 1, front), tip = up ? 0 : bell(Math.min(u, 1 - u), 0.055) * t ** 1.5;
    const q = (1 - turn) ** 2, w = 2 * turn * (1 - turn), e = turn * turn, R = up ? mix(0.061, 0.0585, t) : v < 0.5 ? q * 0.0585 + w * 0.06 + e * 0.0675 : mix(0.0675, 0.083 + 0.022 * frontness, t), y = up ? mix(1.412, 1.452, t) : v < 0.5 ? q * 1.452 + w * 1.471 + e * 1.4615 : mix(1.4615, 1.424 - 0.046 * frontness ** 2, t) - 0.016 * tip;
    return { p: [Math.cos(a) * R, y - 0.026 * front, Math.sin(a) * R * 0.95 - 0.01 + (up ? 0 : 0.014 * frontness * t)], c: base.clone().multiplyScalar(!up && t > 0.86 && t < 0.94 ? 0.9 : 1.02), uv: [u * 2, v * 0.6] };
  }, { loop: false, flip: true });
}
export function button(s: Sculpt, bind: Bind, p: P3, r: number, c: THREE.Color) { s.ball("gloss", bind, p, [r, r, r * 0.38], c, [0, 0, 0], 16, 10); for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) s.ball("gloss", bind, [p[0] + x * r * 0.26, p[1] + y * r * 0.26, p[2] + r * 0.33], [r * 0.12, r * 0.12, r * 0.12], C("#7c6a55"), [0, 0, 0], 6, 5); }
/** A ribbed end of a sleeve or jumper: a short soft roll with fine ridges all around. */
export function ribs(s: Sculpt, bind: Bind, ends: [P3, P3], r: number, n: number, c: THREE.Color, side: () => THREE.Vector3, deep = 1) {
  const fine = s.fine > 0.6, around = fine ? n * 6 : s.n(40, 12); s.tube("cloth", bind, [ends[0], [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2, (ends[0][2] + ends[1][2]) / 2], ends[1]], around, s.n(14, 6), (v, a) => { const roll = Math.sqrt(clamp(1 - (v * 2 - 1) ** 4)), rib = fine ? Math.cos(a * n) : 0; const q = r * (0.86 + 0.14 * roll) * mix(1.02, 0.84, v); return { w: q, d: q * deep, push: 0.0011 * rib, c: c.clone().multiplyScalar(0.92 + 0.1 * rib * 0.8 + 0.06 * roll) }; }, { side, open: true, tile: [3, 1] });
}
/** A line of small stitches. */
export function seam(s: Sculpt, bind: Bind, pts: P3[], c: THREE.Color, r = 0.0014) { s.tube("cloth", bind, pts, 5, s.n(pts.length * 6, 10), (v) => ({ w: r * (0.65 + 0.35 * Math.sign(Math.sin(v * pts.length * 16))), d: r, c })); }

/** Wide, slightly cropped trousers: folds at the hip, behind the knee and above the turned-up hem. */
export function buildTrousers(s: Sculpt, o: Outfit) {
  const base = C(o.trousers);
  s.grid("cloth", (p) => legBind(p[0] >= 0 ? 1 : -1)(p), s.n(90, 24), s.n(26, 8), (u, v) => { const a = u * Math.PI * 2, w = curve([[0, 0.04], [0.25, 0.128], [0.6, 0.142], [1, 0.132]], v), d = curve([[0, 0.03], [0.25, 0.088], [0.6, 0.102], [1, 0.096]], v); return { p: [Math.cos(a) * w, mix(0.775, 0.96, v), Math.sin(a) * d - 0.006], c: base, uv: [u * 6, v * 1.6] }; }, { flip: true });
  for (const k of [-1, 1]) {
    const B = legBind(k), m = (p: P3): P3 => [p[0] * k, p[1], p[2]]; const S = (v: number, a: number) => {
      const w = curve([[0, 0.066], [0.14, 0.0745], [0.45, 0.0715], [0.8, 0.0735], [1, 0.0765]], v), A = k > 0 ? a : Math.PI - a, front = Math.sin(A), knee = bell(v - 0.53, 0.1), hem = step(0.68, 0.96, v), hip = bell(v - 0.12, 0.1);
      const push = 0.0052 * knee * fold(v * 62 + front * 2.4) + 0.0064 * hem * step(1, 0.93, v) * fold(v * 60 + Math.sin(A * 2 + 0.8) * 1.7 + front * 1.2) + 0.0048 * hip * fold(v * 46 - Math.cos(A) * 3.2) + 0.0026 * fold(A * 4 + v * 5) + 0.003 * bell(Math.cos(A), 0.09) * Math.sign(front) * front; return { w, d: w * 0.98, push, c: shade(base.clone().lerp(C("#ffffff"), 0.1 * bell(v - 0.47, 0.1) * clamp(front)), push, 24) };
    };
    s.tube("cloth", B, [m([0.066, 0.885, -0.004]), m([0.072, 0.78, -0.002]), m([0.077, 0.485, 0.004]), m([0.08, 0.2, -0.008])], s.n(76, 20), s.n(130, 30), S, { side: () => new THREE.Vector3(1, 0, 0), open: true, tile: [3, 7] });
    // turned-up hem
    s.grid("cloth", B, s.n(52, 16), s.n(16, 8), (u, v) => { const a = u * Math.PI * 2, prof = v < 0.5 ? [0.0905, mix(0.258, 0.186, v * 2)] : [mix(0.0905, 0.05, (v - 0.5) * 2), mix(0.186, 0.2, (v - 0.5) * 2)], r = prof[0] - 0.004 * bell(v - 0.5, 0.06) - 0.004 * bell(v, 0.05) + 0.002 * Math.sin(a * 4 + k); return { p: [k * 0.08 + Math.cos(a) * r, prof[1] + 0.004 * Math.sin(a * 2 + k), -0.007 + Math.sin(a) * r], c: base.clone().lerp(C("#dfe6ee"), 0.42).multiplyScalar(v > 0.5 ? mix(1, 0.3, (v - 0.5) * 2) : v > 0.36 && v < 0.42 ? 0.86 : 1), uv: [u * 3, v * 0.8] }; }, { flip: false });
    seam(s, B, Array.from({ length: 12 }, (_, i): P3 => { const v = 0.1 + i * 0.08, y = mix(0.885, 0.2, v), q = S(v, k > 0 ? 0 : Math.PI); return [k * (mix(0.066, 0.08, v) + q.w + (q.push ?? 0) + 0.0022), y, -0.004]; }), base.clone().multiplyScalar(0.62), 0.0016);
  }
}

/** Oversized trainers: thick sole, round rubber toe, padded collar, tongue and real laces. */
export function buildShoe(s: Sculpt, k: number, o: Outfit) {
  const B = footBind(k), X = k * 0.083, shoe = C(o.shoe), sole = C(o.sole), trim = C(o.apron), turn = k * 0.09, at = (x: number, y: number, z: number): P3 => { const c = Math.cos(turn), q = Math.sin(turn), G = 1.2; return [X + (x * c + z * q) * G, y < 0.14 ? y * 1.06 : y + 0.0084, -0.012 + (z * c - x * q) * G]; };
  const Z0 = -0.088, Z1 = 0.258, half = (t: number) => curve([[0, 0.036], [0.12, 0.05], [0.36, 0.047], [0.68, 0.0655], [0.86, 0.06], [1, 0.03]], t), out = (a: number, g: number) => { const c = Math.cos(a), t = (1 - c) / 2, z = mix(Z0 - g, Z1 + g, 0.5 - 0.5 * Math.sign(c) * Math.abs(c) ** 0.96), w = (half(t) + g) * Math.abs(Math.sin(a)) ** 0.6; return [Math.sign(Math.sin(a)) * w, z] as const; };
  // sole
  s.grid("gloss", B, s.n(90, 24), s.n(20, 9), (u, v) => { const a = u * Math.PI * 2, q = v < 0.14 ? [mix(-0.05, 0.004, v / 0.14), 0.0015] : v > 0.86 ? [mix(0.007, -0.05, (v - 0.86) / 0.14), 0.043] : [0.007 + 0.0035 * Math.sin(((v - 0.14) / 0.72) * Math.PI), mix(0.003, 0.043, (v - 0.14) / 0.72)], [x, z] = out(a, Math.max(-0.03, q[0])), lift = 0.014 * step(0.15, 0.26, z) + 0.004 * step(-0.05, -0.1, z), band = v > 0.52 && v < 0.62; return { p: at(x * (q[0] < -0.02 ? 0.4 : 1), q[1] + lift, z), c: band ? trim : sole.clone().multiplyScalar(v < 0.3 ? 0.9 : 1) }; }, { flip: true });
  // upper
  const top = (t: number) => curve([[0, 0.07], [0.045, 0.108], [0.12, 0.128], [0.26, 0.133], [0.44, 0.122], [0.62, 0.095], [0.8, 0.079], [0.93, 0.066], [1, 0.05]], t);
  const upper = (u: number, v: number, g = 0): P3 => { const t = clamp(v), z = mix(Z0 - 0.002, Z1 - 0.004, t), a = u * Math.PI, end = Math.sqrt(clamp(1 - Math.max(0, (Math.abs(t - 0.5) - 0.38) / 0.12) ** 2)) * 0.8 + 0.2, w = (half(t) - 0.001 + g) * end, c = Math.cos(a), si = Math.sin(a), lift = 0.014 * step(0.15, 0.26, z), wrinkle = 0.0014 * bell(t - 0.6, 0.05) * Math.sin(t * 260) * si; return at(Math.sign(c) * Math.abs(c) ** 0.72 * w * (1 - 0.24 * si * step(0.75, 0.3, t)), 0.036 + lift + (top(t) - 0.036 + g + wrinkle) * si ** 0.72, z); };
  s.grid("cloth", B, s.n(44, 14), s.n(66, 18), (u, v) => { const heel = step(0.13, 0.11, v), toe = step(0.77, 0.79, v); return { p: upper(u, v), c: shoe.clone().lerp(trim, heel).multiplyScalar(1 - 0.06 * toe), uv: [u * 1.4, v * 3] }; }, { loop: false, flip: true });
  s.grid("gloss", B, s.n(36, 12), s.n(18, 7), (u, v) => { const g = 0.0035 * Math.sqrt(Math.sin(clamp(v * 1.02) * Math.PI) * 0.9 + 0.1); return { p: upper(u, mix(0.8, 1, v), v < 0.02 ? -0.002 : g), c: sole }; }, { loop: false, flip: true });
  for (const e of [-1, 1]) for (let i = 0; i < 2; i++) { const t = 0.4 + i * 0.085, pts: P3[] = []; for (let j = 0; j <= 5; j++) { const g = j / 5; pts.push(upper(0.5 + e * mix(0.47, 0.27, g), t + 0.07 * g, 0.0012)); } s.tube("gloss", B, pts, s.n(8, 5), s.n(16, 7), () => ({ w: 0.0062, d: 0.0018, c: trim })); }
  // ankle: padded collar, sock, tongue
  s.grid("cloth", B, s.n(14, 7), s.n(44, 14), (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, r = 0.0088; return { p: at(Math.cos(b) * (0.037 + Math.cos(a) * r), 0.128 + Math.sin(a) * r * 0.95 - 0.006 * Math.sin(b), 0.0 + Math.sin(b) * (0.045 + Math.cos(a) * r)), c: trim.clone().multiplyScalar(0.96), uv: [u * 0.4, v * 2] }; });
  s.tube("cloth", legBind(k), [at(0, 0.06, 0), at(0, 0.13, 0), at(0, 0.17, 0), [k * 0.08, 0.25, -0.006]], s.n(36, 12), s.n(34, 10), (v) => ({ w: 0.031 + 0.0009 * Math.sin(v * 90), d: 0.036 + 0.0009 * Math.sin(v * 90), c: C(o.sock).multiplyScalar(0.95 + 0.05 * Math.sin(v * 90)) }), { side: () => new THREE.Vector3(1, 0, 0), open: true, tile: [2, 2] });
  s.tube("cloth", B, [at(0, 0.098, 0.082), at(0, 0.128, 0.056), at(0, 0.156, 0.047), at(0, 0.166, 0.046)], s.n(20, 8), s.n(16, 7), (v) => ({ w: 0.024 + 0.004 * v, d: 0.0065, c: shoe.clone().multiplyScalar(0.97) }), { side: () => new THREE.Vector3(1, 0, 0) });
  for (let i = 0; i < 5; i++) { const t = 0.44 + i * 0.062, e = upper(0.5, t, 0.004), l = upper(0.7, t - 0.012, 0.003), r = upper(0.3, t + 0.012, 0.003), l2 = upper(0.62, t, 0.0055), r2 = upper(0.38, t, 0.0055); s.tube("cloth", B, i % 2 ? [l, l2, e, r2, r] : [upper(0.7, t + 0.012, 0.003), l2, e, r2, upper(0.3, t - 0.012, 0.003)], s.n(9, 6), s.n(20, 8), () => ({ w: 0.0042, d: 0.0024, c: C(o.lace) })); for (const p of [l, r]) s.ball("gloss", B, p, [0.0036, 0.0036, 0.0036], C("#d9d2c5"), [0, 0, 0], 8, 6); }
  { const e = upper(0.5, 0.42, 0.006); for (const d of [-1, 1]) { s.tube("cloth", B, [e, [e[0] + d * 0.02, e[1] + 0.012, e[2] + 0.004], [e[0] + d * 0.034, e[1] + 0.002, e[2] + 0.012], [e[0] + d * 0.02, e[1] - 0.004, e[2] + 0.012], e], s.n(8, 5), s.n(24, 10), () => ({ w: 0.0026, d: 0.0026, c: C(o.lace) })); s.tube("cloth", B, [e, [e[0] + d * 0.012, e[1] - 0.004, e[2] + 0.016], [e[0] + d * 0.024, e[1] - 0.018, e[2] + 0.026]], s.n(8, 5), s.n(12, 6), () => ({ w: 0.0025, d: 0.0025, c: C(o.lace) })); } }
}

/** A shopkeeper's apron over the shirt: bib, wide skirt, front pocket, straps and a knot at the back. */
export function buildApron(s: Sculpt, o: Outfit) {
  const c = C(o.apron), dark = c.clone().multiplyScalar(0.74), bind: Bind = (p) => { if (p[1] > 0.92) return trunk(p); const k = step(0.92, 0.7, p[1]), l = step(-0.11, 0.11, p[0]); return [["hips", 1 - k], ["legL", k * 0.86 * l], ["legR", k * 0.86 * (1 - l)], ["hem", k * 0.14]]; }; // the skirt is carried by the thighs, so it never cuts through them
  const wide = (y: number) => curve([[0.6, 1.02], [0.98, 0.98], [1.06, 0.8], [1.12, 0.6], [1.3, 0.5]], y), at = (t: number, y: number, lift = 0): P3 => { const a = Math.PI / 2 - t * wide(y) * 1.28, w = curve([[0.6, 0.172], [0.8, 0.17], [0.98, 0.155], [1.02, 0.151], [1.14, 0.157], [1.3, 0.158]], y), d = curve([[0.6, 0.142], [0.8, 0.135], [0.98, 0.119], [1.02, 0.116], [1.14, 0.123], [1.3, 0.106]], y), h = step(1.0, 0.66, y), f = 0.0125 * h * fold(t * 7.5 + Math.sin(y * 8) * 0.9) + 0.0055 * bell(y - 1.0, 0.055) * fold(t * 19 + y * 12) + 0.0035 * bell(y - 1.13, 0.07) * fold(t * 5 + y * 44), g = Math.max(f, -0.003) + 0.0065; const cc = Math.cos(a), si = Math.sin(a); return [Math.sign(cc) * Math.abs(cc) ** 0.86 * (w + g + lift), y + 0.018 * t * t * step(0.7, 0.6, y), Math.sign(si) * Math.abs(si) ** 0.86 * (d + g + lift) - 0.006]; };
  s.grid("cloth", bind, s.n(110, 28), s.n(100, 26), (u, v) => { const t = (u * 2 - 1), y = mix(0.62, 1.295, v), p = at(t, y), edge = Math.max(Math.abs(t), v > 0.98 ? 1 : 0, v < 0.012 ? 1 : 0), st = Math.abs(Math.abs(t) - 0.95) < 0.012 || Math.abs(v - 0.022) < 0.005 || Math.abs(v - 0.975) < 0.005; const f = Math.hypot(p[0] / 0.165, p[2] / 0.13) - 1; return { p: edge > 0.995 ? at(t, y, -0.004) : p, c: st ? C(o.trim).lerp(c, 0.35) : c.clone().multiplyScalar(clamp(1 + f * 0.75, 0.72, 1.08)), uv: [u * 5, v * 6] }; }, { loop: false, flip: true });
  // pocket
  s.grid("cloth", bind, s.n(50, 14), s.n(26, 8), (u, v) => { const t = (u * 2 - 1) * 0.5, y = mix(0.79, 0.925, v), e = Math.min(1, (0.5 - Math.abs(u - 0.5)) * 24, v * 12), p = at(t, y, 0.001 + 0.0075 * Math.sqrt(clamp(e)) + 0.006 * step(0.6, 1, v) * (1 - (2 * u - 1) ** 2)); return { p, c: Math.abs(u - 0.5) < 0.008 || Math.abs(v - 0.87) < 0.022 || Math.abs(Math.abs(u - 0.5) - 0.465) < 0.008 ? dark : c.clone().multiplyScalar(1.05), uv: [u * 2.4, v * 1.3] }; }, { loop: false, flip: true });
  // things a shopkeeper keeps in it: a marker, a pencil and a tag
  const stick = (t: number, y: number, h: number, r: number, col: string, tip: string) => { const p = at(t, y, 0.006), q = at(t + 0.015, y + h, 0.01); s.tube("gloss", bind, [p, q], s.n(12, 7), s.n(10, 5), (v) => ({ w: r, d: r, c: C(v > 0.72 ? tip : col) })); }; stick(-0.3, 0.87, 0.1, 0.0062, "#2B4C7E", "#16263f"); stick(-0.2, 0.87, 0.085, 0.0048, "#F2B33D", "#e7d2ad");
  { const p = at(0.24, 0.885, 0.014); s.block("cloth", bind, [p[0], p[1] + 0.05, p[2]], [0.036, 0.055, 0.003], 0.0012, C("#F6ECD8"), [-0.1, 0.35, -0.16], 12); s.ball("gloss", bind, [p[0] - 0.003, p[1] + 0.07, p[2] + 0.002], [0.003, 0.003, 0.002], dark, [0, 0, 0], 8, 6); }
  // straps over the shoulders and around the waist
  for (const k of [-1, 1]) { s.tube("cloth", trunk, [at(k * 0.86, 1.288, 0.002), [k * 0.088, 1.376, 0.075], [k * 0.092, 1.419, 0.01], [k * 0.08, 1.386, -0.068], [k * 0.05, 1.25, -0.123], [k * -0.06, 1.05, -0.119]], s.n(10, 6), s.n(60, 18), () => ({ w: 0.0135, d: 0.0026, c }), { side: (_v, p) => new THREE.Vector3(1, 0, 0).addScaledVector(new THREE.Vector3(p.x, 0, 0), 0.1), tile: [0.4, 4] }); button(s, trunk, at(k * 0.82, 1.27, 0.006), 0.0095, C("#d9a441")); }
  s.grid("cloth", trunk, s.n(8, 5), s.n(90, 26), (u, v) => { const b = Math.PI / 2 + 1.1 + v * (Math.PI * 2 - 2.2), a = u * Math.PI * 2; return { p: [Math.cos(b) * (0.152 + Math.cos(a) * 0.003), 1.005 + Math.sin(a) * 0.0115, Math.sin(b) * (0.12 + Math.cos(a) * 0.003) - 0.006], c, uv: [u * 0.4, v * 8] }; });
  for (const k of [-1, 1]) { s.tube("cloth", trunk, [[0, 1.005, -0.13], [k * 0.034, 1.026, -0.142], [k * 0.056, 1.004, -0.14], [k * 0.03, 0.99, -0.138], [0, 1.003, -0.132]], s.n(9, 5), s.n(26, 10), () => ({ w: 0.009, d: 0.0028, c }), { side: () => new THREE.Vector3(0, 1, 0.2) }); s.tube("cloth", on("hem"), [[0, 1.003, -0.132], [k * 0.018, 0.93, -0.142], [k * 0.026, 0.82, -0.15]], s.n(9, 5), s.n(16, 7), () => ({ w: 0.0095, d: 0.0024, c }), { side: () => new THREE.Vector3(1, 0, 0) }); } s.ball("cloth", trunk, [0, 1.004, -0.136], [0.012, 0.012, 0.009], c);
}

/** A canvas bag across the body with parcels looking out of it. */
export function buildBag(s: Sculpt, o: Outfit) {
  const B = on("bag"), canvas = C("#EADBC0"), x = -0.232, z = 0.012, kraft = C("#C79560"), tape = C("#E9D5AE");
  s.grid("cloth", B, s.n(80, 24), s.n(44, 14), (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), si = Math.sin(a), e = 0.42, y = mix(0.665, 0.9, v), full = 0.043 + 0.014 * Math.sin(v * Math.PI * 0.8), shut = v < 0.06 ? 0.55 + 7.5 * v : 1; const f = 0.003 * fold(a * 5 + v * 9) * (1 - v * 0.6); return { p: [x + Math.sign(c) * Math.abs(c) ** e * (full + f) * shut, y - 0.012 * bell(si, 0.5) * v, z + Math.sign(si) * Math.abs(si) ** e * (0.105 + 0.006 * v + f) * (v < 0.06 ? 0.92 + 1.3 * v : 1)], c: v > 0.9 && v < 0.925 ? C(o.apron) : canvas.clone().multiplyScalar(clamp(1 + f * 30, 0.8, 1.05) * mix(0.9, 1, v)), uv: [u * 5, v * 3] }; }, { flip: true });
  s.grid("cloth", B, s.n(60, 20), 2, (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), si = Math.sin(a), k = mix(1, 0.2, v); return { p: [x + Math.sign(c) * Math.abs(c) ** 0.42 * 0.045 * k, 0.885 - v * 0.03, z + Math.sign(si) * Math.abs(si) ** 0.42 * 0.108 * k], c: canvas.clone().multiplyScalar(0.4) }; }, { flip: true });
  for (const [py, pz, h, w, r, dx] of [[0.915, 0.035, 0.14, 0.075, 0.1, 0.003], [0.9, -0.05, 0.12, 0.085, -0.12, -0.004]] as const) { s.block("cloth", B, [x + dx, py, z + pz], [0.062, h, w], 0.004, kraft, [r, 0, r * 0.3], 18); s.block("cloth", B, [x + dx, py + 0.001, z + pz], [0.0635, h + 0.0015, 0.017], 0.002, tape, [r, 0, r * 0.3], 12); }
  s.tube("cloth", (p) => { const k = step(1.0, 1.15, p[1]); return [["bag", 1 - k], ["chest", k]]; }, [[-0.2, 0.88, 0.07], [-0.158, 1.0, 0.118], [-0.075, 1.19, 0.138], [0.03, 1.352, 0.093], [0.078, 1.42, 0.022], [0.066, 1.39, -0.066], [-0.03, 1.22, -0.132], [-0.142, 1.02, -0.122], [-0.2, 0.88, -0.09]], s.n(10, 6), s.n(110, 30), () => ({ w: 0.0135, d: 0.0028, c: canvas.clone().multiplyScalar(0.94) }), { side: (_v, p) => new THREE.Vector3(0.75, 0.62, 0).addScaledVector(new THREE.Vector3(p.x, 0, 0), 0.1), tile: [0.5, 9] });
}

/** The point of the left hand that carries things. */
export const GRIP: P3 = [0.232, 0.79, 0.012];
/** A paper shopping bag with rope handles, tissue paper and a small heart: shop, at first glance. */
export function buildCarrier(s: Sculpt, o: Outfit) {
  const B = on("carry"), c = C(o.apron), cream = C("#FFF3DF"), [x, y1, z] = [GRIP[0] + 0.012, 0.715, GRIP[2]], h = 0.255, wz = 0.105, wx = 0.046, sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.2;
  s.grid("cloth", B, s.n(96, 24), s.n(24, 8), (u, v) => { const a = u * Math.PI * 2, X = sq(Math.cos(a)), Z = sq(Math.sin(a)), crease = 0.006 * bell(Z, 0.12) * Math.abs(X), low = v < 0.02 ? 0.2 : 1; return { p: [x + X * (wx - crease * (1 - v * 0.3)) * low, y1 - h * (1 - v), z + Z * wz * low], c: v > 0.9 ? cream : c.clone().multiplyScalar(mix(0.9, 1.04, v) * (1 - crease * 22)), uv: [u * 0.02, v * 0.02] }; }, { flip: true });
  s.grid("cloth", B, s.n(60, 16), 2, (u, v) => { const a = u * Math.PI * 2, k = mix(0.98, 0.1, v); return { p: [x + sq(Math.cos(a)) * wx * k, y1 - 0.004 - v * 0.02, z + sq(Math.sin(a)) * wz * k], c: C("#7a3a16") }; }, { flip: true });
  for (const [dz, ph] of [[-0.05, 0], [0.005, 2], [0.055, 4]]) s.grid("cloth", B, s.n(30, 10), s.n(16, 7), (u, v) => { const a = u * Math.PI * 2, r = 0.036 * (1 - v * 0.75) * (1 + 0.28 * Math.sin(a * 5 + ph)); return { p: [x + Math.cos(a) * r * 0.8, y1 - 0.012 + v * (0.045 + 0.012 * Math.sin(a * 3 + ph)), z + dz + Math.sin(a) * r], c: C("#FFFFFF").multiplyScalar(0.88 + 0.12 * v), uv: [0, 0] }; }, { flip: true });
  for (const e of [-1, 1]) { s.tube("cloth", B, [[x + e * wx, y1 - 0.02, z - 0.052], [x + e * wx * 0.95, y1 + 0.03, z - 0.045], [GRIP[0] + e * 0.005, GRIP[1] - 0.003, z - 0.022], [GRIP[0] + e * 0.005, GRIP[1] - 0.001, z + 0.022], [x + e * wx * 0.95, y1 + 0.03, z + 0.045], [x + e * wx, y1 - 0.02, z + 0.052]], s.n(9, 5), s.n(50, 16), (v) => ({ w: 0.0036 + 0.0004 * Math.sin(v * 160), d: 0.0036 + 0.0004 * Math.sin(v * 160), c: cream })); }
  // heart on both faces
  for (const e of [-1, 1]) s.grid("gloss", B, s.n(44, 16), s.n(8, 4), (u, v) => { const t = u * Math.PI * 2, k = 0.0026 * (1 - v), hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return { p: [x + e * (wx + 0.0012 + 0.0014 * Math.sqrt(v)), y1 - 0.14 + hy * k, z + hx * k], c: cream }; }, { flip: e < 0 });
}
