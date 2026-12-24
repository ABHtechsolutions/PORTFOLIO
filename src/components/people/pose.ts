import * as THREE from "three";
import type { Person } from "./person";
import type { Habit } from "./life";
import { clamp, type Bone } from "./sculpt";

type V3 = [number, number, number];
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
/** How a hand lies in its resting pose: along the fingers, out of the palm, and towards the thumb. */
const HANDS = Object.fromEntries((["L", "R"] as const).map((s) => { const k = s === "L" ? 1 : -1, d = new THREE.Vector3(k * 0.08, -1, 0.09).normalize(), n = V().crossVectors(new THREE.Vector3(0, 0.06, 1).normalize(), d).multiplyScalar(k).normalize(); return [s, { k, inv: basis(d, n, k).invert() }]; })) as Record<"L" | "R", { k: number; inv: THREE.Quaternion }>;
function basis(d: THREE.Vector3, n: THREE.Vector3, k: number) { const t = V().crossVectors(d, n).multiplyScalar(k); return Q().setFromRotationMatrix(k > 0 ? new THREE.Matrix4().makeBasis(d, n, t) : new THREE.Matrix4().makeBasis(d, n.clone().negate(), t)); }
/** Turns a hand so that the fingers point along `d` and the palm looks along `n`. */
export const facing = (s: "L" | "R", d: THREE.Vector3, n: THREE.Vector3) => { const a = d.clone().normalize(), m = n.clone().addScaledVector(a, -n.dot(a)).normalize(); return basis(a, m, HANDS[s].k).multiply(HANDS[s].inv); };
/** Bends an arm or a leg so that its last joint is exactly at `to`, turned to `q`, with the elbow or knee towards `pole`. Returns how much it was too short. */
export function reach(b: Person["bone"], names: readonly [Bone, Bone, Bone], to: THREE.Vector3, q: THREE.Quaternion, pole: THREE.Vector3) {
  const [A, F, H] = names.map((n) => b[n]), up = A.parent!; up.updateWorldMatrix(true, false); const from = A.position.clone().applyMatrix4(up.matrixWorld), k = up.getWorldScale(V()).x, a = F.position.length() * k, c = H.position.length() * k, d = to.clone().sub(from), full = d.length(), len = clamp(full, Math.abs(a - c) + 0.01 * k, (a + c) * 0.998); d.normalize();
  const bend = Math.acos(clamp((a * a + len * len - c * c) / (2 * a * len), -1, 1)), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), elbow = d.clone().multiplyScalar(Math.cos(bend) * a).addScaledVector(side, Math.sin(bend) * a), low = d.clone().multiplyScalar(len).sub(elbow), W = up.getWorldQuaternion(Q());
  A.quaternion.setFromUnitVectors(F.position.clone().normalize(), elbow.applyQuaternion(W.clone().invert()).normalize()); const Qa = W.multiply(A.quaternion); F.quaternion.setFromUnitVectors(H.position.clone().normalize(), low.applyQuaternion(Qa.clone().invert()).normalize()); H.quaternion.copy(Qa.clone().multiply(F.quaternion).invert().multiply(q)); return Math.max(0, full - (a + c) * 0.998);
}
export const ARM = { L: ["armL", "foreL", "handL"], R: ["armR", "foreR", "handR"] } as const, LEG = { L: ["legL", "shinL", "footL"], R: ["legR", "shinR", "footR"] } as const;

/** A hand: where the wrist is, where the fingers point, where the palm looks and where the elbow goes. */
export type Hand = { to: V3; dir: V3; palm: V3; pole: V3 };
/** A foot: where the ankle is, how far the toes point down, and where the knee goes. */
export type Foot = { to: V3; pitch?: number; yaw?: number; pole: V3 };
export type Body = { hips: V3; tip?: V3; spine?: V3; chest?: V3; head?: V3; L: Hand; R: Hand; footL: Foot; footR: Foot };
const three = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const handMix = (a: Hand, b: Hand, k: number): Hand => (k <= 0 ? a : k >= 1 ? b : { to: three(a.to, b.to, k), dir: three(a.dir, b.dir, k), palm: three(a.palm, b.palm, k), pole: three(a.pole, b.pole, k) });
export const O: V3 = [0, 0, 0];
/** Lays a body pose over the standing person of `Gait`, which keeps breathing, blinking and looking around. All points are in the space of `frame`. */
export function lay(p: Person, frame: THREE.Object3D, s: Body) {
  const b = p.bone, add = (n: Bone, r?: V3) => { if (r) { b[n].rotation.x += r[0]; b[n].rotation.y += r[1]; b[n].rotation.z += r[2]; } };
  const breath = b.chest.rotation.x; b.hips.position.set(...s.hips); b.hips.rotation.set(...(s.tip ?? O)); b.spine.rotation.set(...(s.spine ?? O)); b.chest.rotation.set((s.chest?.[0] ?? 0) + breath, s.chest?.[1] ?? 0, s.chest?.[2] ?? 0); add("head", s.head && [s.head[0], 0, s.head[2]]);
  frame.updateWorldMatrix(true, true); const M = frame.matrixWorld, W = frame.getWorldQuaternion(Q()), at = (v: V3) => new THREE.Vector3(...v).applyMatrix4(M), along = (v: V3) => new THREE.Vector3(...v).applyQuaternion(W).normalize();
  for (const k of ["L", "R"] as const) {
    const h = s[k]; reach(b, ARM[k], at(h.to), facing(k, along(h.dir), along(h.palm)), along(h.pole));
    const f = s[`foot${k}`]; reach(b, LEG[k], at(f.to), W.clone().multiply(Q().setFromEuler(new THREE.Euler(f.pitch ?? 0, f.yaw ?? 0, 0, "YXZ"))), along(f.pole)); b[`toe${k}`].rotation.x = 0;
  }
}
/** A turn of the head to one side has to be taken off again before the next step of `Gait`, which eases it from where it was. */
export class HeadTurn { private last = 0; before(p: Person) { p.bone.head.rotation.y -= this.last; this.last = 0; } after(p: Person, v: number) { p.bone.head.rotation.y += v; this.last = v; } }

/** Where the free hand goes, measured from the head or from the chest, so it still fits when the head moves. The tips of the fingers are about 0.14 further along `dir`. */
const HABITS: Record<Exclude<Habit, "prop">, { on: "head" | "chest"; hand: Hand; other?: Hand; stir: number }> = {
  hair: { on: "head", hand: { to: [-0.228, 0.205, 0.095], dir: [0.12, 1, -0.12], palm: [1, 0, 0.1], pole: [-1, -0.35, 0.25] }, stir: 0.014 }, glasses: { on: "head", hand: { to: [-0.105, 0.105, 0.262], dir: [0.62, 0.8, -0.04], palm: [0.4, -0.2, -1], pole: [-1, -0.7, 0.1] }, stir: 0.004 },
  chin: { on: "head", hand: { to: [-0.1, -0.05, 0.225], dir: [0.55, 0.85, -0.12], palm: [0.3, 0.1, -1], pole: [-0.7, -1, 0.1] }, stir: 0.003 }, watch: { on: "chest", hand: { to: [-0.055, 0.07, 0.29], dir: [1, 0.12, 0.05], palm: [0, -1, -0.35], pole: [-1, -0.7, 0] }, stir: 0.003 },
  stretch: { on: "chest", hand: { to: [-0.25, 0.605, 0.02], dir: [-0.05, 1, -0.05], palm: [0.2, 0, 1], pole: [-1, 0, 0.3] }, stir: 0.012 }, fold: { on: "chest", hand: { to: [0.075, -0.05, 0.205], dir: [1, 0.12, -0.25], palm: [0, -0.1, -1], pole: [-1, -0.8, 0.2] }, other: { to: [-0.07, -0.005, 0.225], dir: [-1, 0.1, -0.25], palm: [0, -0.1, -1], pole: [1, -0.8, 0.2] }, stir: 0.002 },
};
const KEEP = [Q(), Q(), Q()];
/** Lays a habit over whatever the arm was doing, `k` from 0 to 1. `both`: the other hand is free as well. */
export function doHabit(p: Person, frame: THREE.Object3D, h: Habit, k: number, t: number, both: boolean) {
  if (h === "prop") return; const { on, hand, other, stir } = HABITS[h], b = p.bone, w = clamp(Math.abs(k)); if (w < 0.002) return; frame.updateWorldMatrix(true, false); b[on].updateWorldMatrix(true, false); const at = frame.getWorldQuaternion(Q());
  for (const [s, H] of [["R", hand], ["L", both ? other : undefined]] as const) { if (!H) continue; const bones = ARM[s].map((n) => b[n]); bones.forEach((x, i) => KEEP[i].copy(x.quaternion)); const M = b[on].matrixWorld, along = (v: V3) => new THREE.Vector3(...v).applyQuaternion(at).normalize();
    const goal = new THREE.Vector3(H.to[0], H.to[1] + Math.sin(t * 5.2) * stir, H.to[2] + Math.cos(t * 4.1) * stir * 0.5).applyMatrix4(M); reach(b, ARM[s], goal, facing(s, along(H.dir), along(H.palm)), along(H.pole)); bones.forEach((x, i) => { const full = x.quaternion.clone(); x.quaternion.copy(KEEP[i]).slerp(full, w); }); }
}
/** Who wears a watch. */
export const WATCH = ["startup", "doctor", "teacher", "trainer", "real-estate", "travel", "photographer", "events", "manufacturer", "it-company"];
/** Which habits suit somebody. */
export const habitsOf = (c: { id: string; hair: { style: string }; extras?: readonly string[]; prop: string }): Habit[] => { const x = c.extras ?? [], hat = ["chefHat", "hardHat", "beret", "sunHat", "cap", "headphones", "headset"].some((h) => x.includes(h)); return [...(WATCH.includes(c.id) ? ["watch" as const] : []), "stretch", "fold", "chin", "prop", ...(hat || c.hair.style === "crop" ? [] : ["hair" as const]), ...(x.includes("glasses") ? ["glasses" as const, "glasses" as const] : [])]; };
