import gsap from "gsap";
import { ASK, INTROS, REPLIES } from "@/data/chat";
import { CHARACTERS } from "./config";
import { restOf } from "./motion";
import { reach, type Pose } from "./rig";

/** Read by every character on each frame. `with` holds each one's partner, `at` whom they look at (-1 = the visitor). */
export type Chat = { on: boolean; with: number[]; at: number[] };
export const newChat = (): Chat => ({ on: false, with: CHARACTERS.map(() => -1), at: CHARACTERS.map(() => -1) });
export type Say = { i: number; text: string } | null;

/** Three neighbouring pairs from the characters on screen, so everyone steps forward. */
export const pairsOf = (v: number[]): [number, number][] => (v.length < 2 ? [] : v.length === 2 ? [[v[0], v[1]]] : v.length === 3 ? [[v[0], v[1]], [v[1], v[2]]] : [[v[0], v[1]], [v[2], v[3]], v[4] === undefined ? [v[1], v[2]] : [v[3], v[4]]]);
const CENTRE = -1; // the closing question belongs to everyone

/** One conversation as one timeline, so it can be paused, resumed or stopped at any moment. */
export function conversation(poses: Pose[], chat: Chat, say: (s: Say) => void, o: { still: boolean; solo: boolean; view: number[]; end: () => void }) {
  const tl = gsap.timeline(), C = CHARACTERS; chat.on = true;
  const line = (i: number, text: string, at: number, listener = -1) => {
    tl.call(() => say({ i, text }), [], at).call(() => say(null), [], at + 3); if (o.still || i < 0) return;
    const p = poses[i], R = restOf(C[i]);
    tl.to(p, { talk: 1, duration: 0.15 }, at).to(p, { talk: 0, duration: 0.15 }, at + 2.3).to(p, { smile: 0.7, headZ: 0.05, duration: 0.4 }, at);
    [0.1, 0.85, 1.6].forEach((d, k) => tl.to(p, { armRx: R.armRx - 0.32, elbRx: R.elbRx - 0.45, armRz: R.armRz - (k % 2 ? 0.12 : 0.3), headX: -0.06, duration: 0.32, ease: "sine.out" }, at + d).to(p, { armRx: R.armRx, elbRx: R.elbRx, armRz: R.armRz, headX: 0.03, duration: 0.36, ease: "sine.inOut" }, at + d + 0.34));
    if (listener >= 0) [0.7, 1.7].forEach((d) => tl.to(poses[listener], { headX: 0.17, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 3 }, at + d));
  };
  let t = 0.1; const met = new Set<number>();
  if (o.solo || o.still) { // phones and reduced motion: one at a time, everyone stays in place
    o.view.forEach((i) => { const c = C[i];
      if (!o.still) { tl.to(poses[i], { squash: 0.06, duration: 0.14, yoyo: true, repeat: 1 }, t).to(poses[i], { step: 0.5, light: 1, duration: 0.4, ease: "power3.out" }, t).to(poses[i], { step: 0, light: 0, duration: 0.4, ease: "power2.inOut" }, t + 3.2); }
      line(i, INTROS[c.id], t + 0.25); t += 3.8;
    });
  } else pairsOf(o.view).forEach(([a, b], n) => {
    const A = poses[a], B = poses[b];
    tl.call(() => { chat.with[a] = b; chat.with[b] = a; chat.at = chat.at.map((_, i) => (i === a ? b : i === b ? a : i < a ? a : b)); }, [], t);
    tl.to(A, { turn: 0.62, duration: 0.5, ease: "power2.inOut" }, t).to(B, { turn: -0.62, duration: 0.5, ease: "power2.inOut" }, t);
    // each waves with the arm away from the other, so they never touch
    const hi = (p: Pose, side: 1 | -1, R: Pose, at: number) => { const z = side === 1 ? "armLz" : "armRz"; tl.to(p, { ...reach(side, side * 0.66, 1.35, 0.1), propX: -side * 0.11, smile: 1, duration: 0.4, ease: "back.out(1.6)" }, at).to(p, { [z]: `+=${side * 0.3}`, duration: 0.18, ease: "sine.inOut", yoyo: true, repeat: 3 }, at + 0.4).to(p, { armLx: R.armLx, armLz: R.armLz, elbLx: R.elbLx, armLs: 1, armRx: R.armRx, armRz: R.armRz, elbRx: R.elbRx, armRs: 1, propX: R.propX, duration: 0.4, ease: "power2.inOut" }, at + 1.15); };
    hi(A, -1, restOf(C[a]), t + 0.75); hi(B, 1, restOf(C[b]), t + 0.95); t += 2.6;
    if (met.has(a) && !met.has(b)) { line(b, INTROS[C[b].id], t, a); t += 3.25; line(a, REPLIES[n % REPLIES.length], t, b); t += 3.3; } // a has already said who they are
    else { line(a, INTROS[C[a].id], t, b); t += 3.25; line(b, REPLIES[n % REPLIES.length], t, a); t += 3.25; line(b, INTROS[C[b].id], t, a); t += 3.3; }
    met.add(a).add(b);
    tl.to([A, B], { turn: 0, headX: 0, headZ: 0, smile: 0, duration: 0.5, ease: "power2.inOut" }, t).call(() => { chat.with[a] = chat.with[b] = -1; }, [], t); t += 1;
  });
  tl.call(() => { chat.with.fill(-1); chat.at.fill(-1); }, [], t);
  if (!o.still) tl.to(o.view.map((i) => poses[i]), { smile: 1, light: 1, headZ: 0.05, duration: 0.5, stagger: 0.08, ease: "back.out(1.6)" }, t);
  line(CENTRE, ASK, t + 0.3); tl.call(() => o.end(), [], t + 4.2); return tl;
}

/** Everyone returns to their own place and looks at the visitor again. */
export function endConversation(poses: Pose[], chat: Chat) {
  chat.on = false; chat.with.fill(-1); chat.at.fill(-1);
  poses.forEach((p, i) => { const { walk: _w, stride: _s, ...r } = restOf(CHARACTERS[i]); void _w; void _s; gsap.to(p, { ...r, duration: 0.5, ease: "power3.out", overwrite: true }); });
}
