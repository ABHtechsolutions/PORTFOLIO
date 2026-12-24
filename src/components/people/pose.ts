import * as THREE from "three";
import type { Person } from "./person";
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
