import * as THREE from "three";
import { J } from "./body";
import type { Person } from "./person";
import { STILL, type Face } from "./life";
import { clamp, mix, step } from "./sculpt";

/** Everything that brings a person to life. `walk` blends from standing (0) to walking (1). */
export type Mind = { walk: number; smile: number; talk: number; lookX: number; lookY: number; /** an expression on top */ face?: Face };
const TAU = Math.PI * 2, wrap = (v: number) => ((v % 1) + 1) % 1;
/** One full stride (two steps): how far it carries and how long it takes. */
export const STRIDE = 0.8, PERIOD = 1.12, STANCE = 0.6;
const L1 = J.leg[1] - J.shin[1], L2 = J.shin[1] - J.foot[1], ANKLE = J.foot[1], HEEL = 0.091, BALL = 0.152;

/** Where one foot is during a stride: heel lands first, the foot rolls flat, then pushes off from the toes and swings through. */
function footAt(p: number, stance = STANCE) {
  const reach = STRIDE * STANCE; let z: number, tilt: number, lift = 0;
  if (p < stance) { const t = p / stance; z = reach / 2 - reach * t; tilt = t < 0.18 ? -0.4 * (1 - step(0, 0.18, t)) : 0.95 * step(0.58, 1, t) ** 1.5; }
  else { const t = (p - stance) / (1 - stance), e = t * t * (3 - 2 * t); z = mix(-reach / 2, reach / 2, mix(t, e, 0.75)); tilt = mix(0.95, -0.4, step(0, 0.72, t)) + 0.05 * Math.sin(t * Math.PI); lift = 0.062 * Math.sin(Math.min(1, t * 1.12) * Math.PI) ** 1.2 * (1 - 0.35 * t); }
  const pivot = tilt < 0 ? -HEEL : BALL, c = Math.cos(tilt), s = Math.sin(tilt), dz = -pivot; // the ankle turns around the heel or the ball of the foot
  return { z: z + pivot + ANKLE * s + dz * c, y: ANKLE * c - dz * s + lift, tilt };
}
/** A value that follows another one late and swings past it, like cloth on a string. */
class Sway { x = 0; v = 0; constructor(private k: number, private d: number) {} to(target: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.k * (target - this.x) - this.d * this.v) * h; this.x += this.v * h; } return this.x; } }

export class Gait {
  private t = 0; phase = 0; private blinkAt = 1.6; private blink = 0; private sway = { hemX: new Sway(90, 7), hemZ: new Sway(90, 7), bagX: new Sway(60, 4), bagZ: new Sway(60, 4), bun: new Sway(160, 11), lock: new Sway(80, 6), lockZ: new Sway(80, 6) }; private drag = new Sway(46, 3.2); private eye = { tilt: 0, x: 0, y: 0, tx: 0, ty: 0, next: 1, jx: 0, jy: 0, jump: 0.5 }; private body = 0;
  constructor(private p: Person, private seed = 0) { this.t = seed * 3.1; this.blinkAt = this.t + 1.6; }
  /** `stance` is the share of a stride each foot spends on the ground: less than usual makes longer, faster steps. */
  update(dt: number, m: Mind, phase?: number, stance = STANCE) {
    this.t += dt; const F = m.face ?? STILL; const { bone: b, rest: r } = this.p, t = this.t, w = m.walk; this.phase = phase === undefined ? wrap(this.phase + (dt / PERIOD) * w) : wrap(phase); const f = this.phase, a = f * TAU; // left foot lands at 0, right foot at 0.5
    // standing: breathe, and move the weight slowly from one leg to the other
    const breath = Math.sin(t * 1.55), idle = 1 - w, lean = Math.sin(t * 0.42 + this.seed) * 0.6 + Math.sin(t * 0.23) * 0.4, weight = Math.sign(lean) * Math.abs(lean) ** 0.6;
    const hipX = w * 0.017 * Math.cos(a - 0.9) + idle * weight * 0.03, hipY = w * (-0.007 - 0.0125 * Math.cos(a * 2 - 0.45)) - idle * (0.004 + 0.007 * Math.abs(weight)), yaw = w * 0.13 * Math.cos(a), roll = w * -0.052 * Math.sin(a + 0.35) + idle * weight * 0.05;
    b.hips.position.set(hipX, r.hips.y + hipY, 0); b.hips.rotation.set(w * 0.035, -yaw, roll, "YXZ");
    b.spine.rotation.set(w * 0.02 + breath * 0.006, yaw * 0.7, -roll * 0.75); b.chest.rotation.set(w * 0.012 - breath * 0.011 - idle * 0.012, yaw * 1.15, -roll * 0.55 + w * 0.016 * Math.sin(a), "YXZ"); b.chest.scale.set(1 + breath * 0.004, 1, 1 + breath * 0.009);
    // legs reach for where the feet should be
    for (const [k, S, q] of [[1, "L", f], [-1, "R", wrap(f + 0.5)]] as const) {
      const g = footAt(q, stance), stand = { z: k > 0 ? 0.012 : -0.014, y: ANKLE, tilt: 0 }, z = mix(stand.z, g.z, w), y = mix(stand.y, g.y, w), tilt = g.tilt * w, x = k * mix(0.084, 0.058, w), hip = new THREE.Vector3(k * J.leg[0], r.legL.y, 0).applyEuler(b.hips.rotation).add(b.hips.position), d = new THREE.Vector3(x, y, z).sub(hip).applyQuaternion(b.hips.quaternion.clone().invert());
      const side = Math.atan2(d.x - 0 * k, -d.y), flat = Math.hypot(d.x, d.y), len = clamp(Math.hypot(flat, d.z), 0.2, (L1 + L2) * 0.9995), dir = Math.atan2(d.z, flat), A = Math.acos(clamp((L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), -1, 1)), B = Math.acos(clamp((L2 * L2 + len * len - L1 * L1) / (2 * L2 * len), -1, 1));
      const thigh = dir + A, shin = dir - B; b[`leg${S}`].rotation.set(-thigh, k * 0.05, side, "ZXY"); b[`shin${S}`].rotation.x = thigh - shin; b[`foot${S}`].rotation.set(shin + tilt - b.hips.rotation.x, 0, -side - b.hips.rotation.z); b[`toe${S}`].rotation.x = -Math.max(0, tilt) * 0.92;
    }
    // arms swing against the legs; the elbow follows a moment later
    for (const S of ["L", "R"] as const) b[`arm${S}`].position.y = r[`arm${S}`].y + breath * 0.0028; // the shoulders rise with every breath
    for (const [k, S, o] of [[1, "L", 0], [-1, "R", Math.PI]] as const) { const swing = Math.cos(a + o), late = Math.cos(a + o - 0.55), out = k < 0 ? 0.13 : 0.12; b[`arm${S}`].rotation.set(w * ((k > 0 ? 0.24 : 0.42) * swing + 0.04) + idle * (0.02 + breath * 0.008), 0, k * (out - idle * 0.03 + w * 0.02 + breath * 0.004), "ZXY"); b[`fore${S}`].rotation.set(-(w * (0.3 - 0.2 * late) * (k > 0 ? 0.55 : 1) + idle * (k > 0 ? 0.08 : 0.2)), 0, -k * 0.03); b[`hand${S}`].rotation.set(w * 0.12 * Math.cos(a + o - 1.1) - 0.04, 0, k * 0.03); }
    // the head stays calm and looks where the eyes look
    const e = this.eye; if (t > e.next) { e.next = t + 0.9 + ((t * 7.3) % 1) * 2.6; e.tx = idle * (((t * 13.7) % 1) - 0.5) * 0.9; e.ty = (((t * 5.9) % 1) - 0.5) * 0.35; } if (t > e.jump) { e.jump = t + 0.28 + ((t * 11.3) % 1) * 0.75; e.jx = (((t * 17.1) % 1) - 0.5) * 0.09; e.jy = (((t * 23.9) % 1) - 0.5) * 0.07; } /* tiny jumps, so nobody stares */ const wantX = clamp(m.lookX + F.lookX, -1, 1), wantY = clamp(m.lookY + F.lookY, -1, 1), s = 1 - Math.exp(-dt * 16), gx = clamp(wantX + e.tx * 0.5 + e.jx, -1, 1), gy = clamp(wantY + e.ty * 0.5 + e.jy, -1, 1); e.x += (gx - e.x) * s; e.y += (gy - e.y) * s; this.p.gaze(e.x, e.y);
    const slow = 1 - Math.exp(-dt * 4), hx = clamp(wantX * 0.8 + e.tx * 0.35, -1, 1), hy = wantY + e.ty * 0.2; this.body += (hx * idle - this.body) * (1 - Math.exp(-dt * 1.7)); b.spine.rotation.y += this.body * 0.07; b.chest.rotation.y += this.body * 0.09; /* the eyes go first, then the head, and the body last */ b.neck.rotation.y += (hx * 0.18 - yaw * 0.45 - b.neck.rotation.y) * slow; b.neck.rotation.x = 0.03 + w * -0.03; b.head.rotation.y += (hx * 0.3 - yaw * 0.2 * 0 - b.head.rotation.y) * slow; e.tilt += (-hy * 0.2 - w * 0.02 - e.tilt) * slow; b.head.rotation.x = e.tilt; /* kept apart from the bone, so a nod laid on top never adds up */ b.head.rotation.z = -roll * 0.25 + idle * 0.035 * Math.sin(t * 0.5 + 1) + m.smile * 0.03 + F.lean; b.head.rotation.x += F.nod;
    // blink, now and then twice
    if (t > this.blinkAt) { this.blink = 1; this.blinkAt = t + ((t * 3.7) % 1 < 0.2 ? 0.28 : 2.2 + ((t * 9.1) % 1) * 2.8); } this.blink = Math.max(0, this.blink - dt / 0.17); const shut = Math.sin(clamp(this.blink) * Math.PI) ** 0.7; for (const S of ["L", "R"] as const) { b[`lid${S}`].rotation.x = Math.max(shut * 1.12, clamp(shut * 1.12 - e.y * 0.12 + m.smile * 0.05 + F.lids * 0.42, -0.2, 1.12)); b[`brow${S}`].position.y = r[`brow${S}`].y + m.smile * 0.006 + e.y * 0.004 - shut * 0.002 + F.brow * 0.013 + F.skew * (S === "L" ? 0.009 : -0.004) - F.knit * 0.007; b[`brow${S}`].position.x = r[`brow${S}`].x - (S === "L" ? 1 : -1) * F.knit * 0.006; b[`brow${S}`].rotation.z = (S === "L" ? 1 : -1) * (m.smile * 0.03 + F.knit * 0.16 - F.brow * 0.05); }
    this.p.mood(clamp((m.smile + F.smile) * (1 - 0.75 * clamp(F.round))), clamp(m.talk + F.open), clamp(F.round));
    // things that hang: hem, bag, bun and loose strands
    const y = this.sway, bob = Math.cos(a * 2 - 0.3) * w; b.hem.rotation.x = clamp(y.hemX.to(w * (0.05 + 0.1 * Math.sin(a * 2 + 0.4)), dt), -0.3, 0.3); b.hem.rotation.z = y.hemZ.to(w * 0.08 * Math.sin(a) - roll * 0.6, dt); b.bag.rotation.x = y.bagX.to(w * 0.12 * Math.cos(a), dt); b.bag.rotation.z = -0.02 + y.bagZ.to(w * -0.05 * Math.sin(a) + roll * 0.5, dt); b.bun.rotation.x = y.bun.to(bob * 0.05, dt); b.bun.rotation.z = roll * 0.4;
    const arm = b.armL.rotation.x + b.foreL.rotation.x + b.handL.rotation.x + b.chest.rotation.x + b.spine.rotation.x + b.hips.rotation.x; b.carry.rotation.set(-arm + this.drag.to(w * 0.16 * Math.sin(a + 0.4), dt), 0, -(b.armL.rotation.z + b.foreL.rotation.z + b.handL.rotation.z) - 0.02 - b.hips.rotation.z * 0.6); // the bag hangs straight down, whatever the arm does
    const l = y.lock.to(bob * 0.09 - w * 0.05, dt), z = y.lockZ.to(yaw * 0.35, dt); for (const S of ["L", "R"] as const) b[`lock${S}`].rotation.set(l, 0, z);
  }
}
