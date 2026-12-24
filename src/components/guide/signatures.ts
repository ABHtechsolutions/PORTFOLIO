import type gsap from "gsap";
import type { Signature } from "@/data/guide";
import { reach, STORY0, type Pose } from "@/components/characters/rig";
import type { Place, Stagecraft } from "./director";
import type { Fx } from "./fx";
import { confetti } from "./confetti";

/** What a signature move may use. `dir` is the side with free space next to the guide, or null when there is none. */
export type Kit = {
  tl: gsap.core.Timeline; pose: Pose; craft: Stagecraft; place: Place; rest: Partial<Pose>; dir: 1 | -1 | null; fx: Fx; rise: number; colors: string[];
  to: (v: Partial<Pose>, at: number, d?: number, ease?: string) => void; jump: (at: number, h?: number) => void; solids: () => import("@/lib/free-space").Box[];
};

const back = (k: Kit, at: number) => k.to({ ...k.rest, turn: 0 }, at, 0.4);
/** Shows the object beside the guide, or held in front of the chest when there is no space beside. */
function show(k: Kit, at: number, o: { keep?: boolean } = {}) {
  const { tl, craft: c, dir } = k; Object.assign(c, { a: 0, b: 0, story: Object.assign(c.story, STORY0), ...(dir ? { ix: dir * 1.4, iy: 0, iz: 0.1, is: 1, ir: -dir * 0.22 } : { ix: 0, iy: 0.16, iz: 0.95, is: 0.62, ir: 0 }) });
  tl.fromTo(c, { item: 0 }, { item: 1, duration: 0.5, ease: "back.out(1.7)", immediateRender: false, overwrite: "auto" }, at);
  if (dir) k.to({ turn: dir * 0.35, smile: 0.7, ...(o.keep ? {} : { ...reach(dir, dir * 0.78, 1.08, 0.35), propX: -dir * 0.12 }) }, at, 0.45, "back.out(1.5)");
  else k.to({ prop: 0, ...reach(1, 0.5, 0.72, 0.8), ...reach(-1, -0.5, 0.72, 0.8), smile: 0.7 }, at, 0.4);
}
const hide = (k: Kit, at: number) => k.tl.to(k.craft, { item: 0, duration: 0.3, ease: "back.in(1.6)" }, at);
/** Small quick hand movements, like typing or writing. */
const busy = (k: Kit, at: number, n: number, d = 0.12) => { for (let i = 0; i < n; i++) k.to(i % 2 ? { armLx: (k.rest.armLx ?? 0) - 0.12, armRx: k.rest.armRx } : { armRx: (k.rest.armRx ?? 0) - 0.12, armLx: k.rest.armLx }, at + i * d, d, "sine.inOut"); };
const here = (k: Kit) => [k.place.x, k.place.y - 1.4 * k.place.u] as const;
const head = (k: Kit) => k.fx.heading(...here(k));

export const SIGNATURES: Record<Exclude<Signature, "parcel-cart">, (k: Kit) => void> = {
  "serve-button"(k) {
    const { tl, craft: c } = k, d = k.dir ?? 1;
    k.to({ ...reach(d, d * 0.78, 1.12, 0.45), propX: d * 0.78, propY: 0.5, propZ: -0.1, turn: d * 0.12, smile: 1, headZ: -d * 0.06 }, 0.1, 0.6, "back.out(1.4)");
    tl.call(() => { Object.assign(c, { a: 0, b: 0, ix: d * 0.8, iy: 1.42, iz: 0.52, is: 1, ir: 0 }); }, [], 0.6).fromTo(c, { item: 0 }, { item: 1, duration: 0.3, immediateRender: false, overwrite: "auto" }, 0.62).to(c, { a: 1, duration: 0.55, ease: "back.out(2)" }, 0.7);
    tl.call(() => k.fx.plate(k.fx.button(...here(k))), [], 0.9); k.to({ headX: 0.14 }, 1.4, 0.2); k.to({ headX: 0 }, 1.65, 0.25); hide(k, 3.6); back(k, 3.8);
  },
  "portal-card"(k) {
    const { tl, craft: c } = k; k.to({ headX: 0.16, smile: 0.4 }, 0, 0.3); busy(k, 0.1, 9);
    show(k, 1.3); tl.set(c.story, { travel: 1, sketch: 1 }, 1.31).to(c.story, { fill: 1, duration: 1.1, ease: "power1.inOut" }, 1.4).to(c.story, { glow: 1, duration: 0.4 }, 2.5); k.to({ headX: 0, smile: 1 }, 1.3, 0.4); hide(k, 4.4); back(k, 4.5);
  },
  "type-card"(k) {
    const { tl, craft: c } = k; show(k, 0.2, { keep: true }); if (k.dir) busy(k, 0.4, 20, 0.13); k.to({ headX: 0.1 }, 0.4, 0.3);
    tl.set(c.story, { travel: 1 }, 0.25).to(c.story, { sketch: 1, duration: 1.6, ease: "none" }, 0.4).to(c.story, { fill: 1, duration: 1.3, ease: "none" }, 1.6).to(c.story, { glow: 1, duration: 0.4 }, 3); k.to({ headX: 0, smile: 1, light: 1 }, 3, 0.3); k.jump(3, 0.18); hide(k, 4.6); back(k, 4.7);
  },
  "rocket-ride"(k) {
    const { tl, craft: c, place: p } = k, y = p.y, up = k.rise, d = k.dir ?? 1; // held in one hand, it pulls the guide up
    tl.call(() => { Object.assign(c, { a: 0, b: 0, ix: d * 0.74, iy: 1.12, iz: 0.34, is: 1.25, ir: 0 }); }, [], 0).fromTo(c, { item: 0 }, { item: 1, duration: 0.45, ease: "back.out(1.7)", immediateRender: false, overwrite: "auto" }, 0.05);
    k.to({ ...reach(d, d * 0.62, 1.16, 0.42), propX: -d * 0.12, smile: 1 }, 0.05, 0.4, "back.out(1.5)"); k.to({ squash: 0.09 }, 0.5, 0.35); tl.to(c, { a: 1, duration: 0.3 }, 0.6).to(k.pose, { headZ: 0.05, duration: 0.06, yoyo: true, repeat: 9 }, 0.6);
    k.to({ squash: -0.04, headZ: -d * 0.12, headX: -0.15, light: 1 }, 1.15, 0.3, "power2.out");
    tl.to(p, { y: y - up, duration: 0.95, ease: "power2.inOut" }, 1.15).to(p, { y: y - up * 0.86, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: 1 }, 2.1).to(p, { y, duration: 0.85, ease: "power2.in" }, 3).to(c, { a: 0.35, duration: 0.4 }, 3);
    k.to({ squash: 0.12, headX: 0 }, 3.82, 0.12); k.to({ squash: 0 }, 3.95, 0.5, "elastic.out(1,0.5)"); hide(k, 3.9); back(k, 4.1);
  },
  checkup(k) {
    show(k, 0.1); k.tl.to(k.craft, { a: 1, duration: 0.4 }, 0.5).call(() => k.fx.heartbeat(head(k)), [], 0.6); k.to({ headX: 0.14 }, 1.1, 0.2); k.to({ headX: 0, smile: 1 }, 1.4, 0.3); k.to({ headX: 0.14 }, 2.4, 0.2); k.to({ headX: 0 }, 2.65, 0.3); hide(k, 4); back(k, 4.1);
  },
  "chalk-line"(k) {
    show(k, 0.1); const d = k.dir; k.tl.call(() => k.fx.underline(head(k)), [], 0.7).to(k.craft, { a: 1, duration: 0.8, ease: "power1.inOut" }, 0.7);
    if (d) { k.to(reach(d, d * 0.62, 1.15, 0.5), 0.6, 0.2); k.to(reach(d, d * 0.95, 1.12, 0.4), 0.8, 0.7, "power1.inOut"); } k.to({ headZ: 0.07, smile: 1 }, 1.7, 0.3); hide(k, 4); back(k, 4.1);
  },
  "heavy-heading"(k) {
    const { tl, pose } = k, up = { ...reach(1, 0.36, 1.88, 0.3), ...reach(-1, -0.36, 1.88, 0.3), propY: 1.7, propZ: -0.24 }, low = { ...reach(1, 0.38, 1.02, 0.5), ...reach(-1, -0.38, 1.02, 0.5), propY: 0.42, propZ: -0.02 };
    k.to({ ...low, squash: 0.1, headX: 0.06 }, 0, 0.45); tl.call(() => k.fx.lift(head(k)), [], 0.5);
    [0.5, 1.5].forEach((t) => { k.to({ ...up, squash: -0.03, smile: 0.2, headX: -0.16, light: 1 }, t, 0.5, "power2.out"); k.to({ ...low, squash: 0.08, headX: 0.05 }, t + 0.7, 0.35, "power2.in"); });
    tl.to(pose, { headZ: 0.03, duration: 0.07, yoyo: true, repeat: 5 }, 1.6); k.to({ ...up, smile: 1, squash: 0 }, 2.55, 0.5, "power2.out"); back(k, 3.7);
  },
  "trim-line"(k) {
    show(k, 0.1, { keep: true }); const d = k.dir ?? 1; k.tl.call(() => k.fx.trim(head(k)), [], 0.7).to(k.craft, { a: 1, duration: 1.8, ease: "none" }, 0.7);
    if (k.dir) k.to({ ...reach(d, d * 0.72, 1.0, 0.5), propX: d * 0.72, propY: 0.36, propZ: 0 }, 0.35, 0.4); k.tl.to(k.pose, { propSpin: 0.35, duration: 0.15, ease: "sine.inOut", yoyo: true, repeat: 11 }, 0.7); k.to({ headZ: d * 0.08, smile: 1 }, 2.6, 0.3); hide(k, 4); back(k, 4.1);
  },
  "drape-colour"(k) {
    show(k, 0.1); k.tl.to(k.craft, { a: 1, duration: 0.9, ease: "bounce.out" }, 0.8).call(() => k.fx.drape(), [], 0.8); if (k.dir) { k.to(reach(k.dir, k.dir * 0.7, 1.55, 0.3), 0.4, 0.3); k.to(reach(k.dir, k.dir * 0.82, 0.95, 0.4), 0.8, 0.5); } k.to({ headZ: 0.08, smile: 1 }, 1.8, 0.3); hide(k, 4.8); back(k, 4.9);
  },
  "unlock-card"(k) {
    show(k, 0.1); const d = k.dir; if (d) { k.to({ ...reach(d, d * 0.78, 0.92, 0.5), propX: d * 0.7, propY: 0.28, propZ: 0.02 }, 0.5, 0.45); k.tl.to(k.pose, { propTilt: 1.2, duration: 0.35, ease: "power2.inOut", yoyo: true, repeat: 1 }, 1.05); }
    k.tl.call(() => k.fx.unlock(k.fx.card(...here(k))), [], 1.25).to(k.craft, { b: 1, duration: 0.7, ease: "back.out(1.4)" }, 1.4); k.to({ smile: 1, light: 1 }, 1.5, 0.3); hide(k, 4.2); back(k, 4.3);
  },
  "paper-plane"(k) {
    show(k, 0.1); const d = k.dir ?? 1; k.to({ ...reach(-d as 1 | -1, -d * 0.7, 1.2, -0.1), turn: -d * 0.15 }, 0.7, 0.35); k.to({ ...reach(-d as 1 | -1, -d * 0.3, 1.75, 0.45), headX: -0.18, smile: 1 }, 1.1, 0.18, "power3.out");
    k.tl.call(() => k.fx.plane(k.place.x, k.place.y - 2 * k.place.u), [], 1.18); k.to({ headX: 0, ...reach(-d as 1 | -1, -d * 0.7, 1.45, 0.1) }, 2.4, 0.4); hide(k, 4.2); back(k, 4.3);
  },
  "snap-frame"(k) {
    const { tl, craft: c } = k; k.to({ propY: 0.66, propZ: 0.12, ...reach(1, 0.3, 1.32, 0.68), ...reach(-1, -0.3, 1.32, 0.68), headZ: 0.06 }, 0, 0.45, "back.out(1.4)");
    tl.to(k.pose, { light: 2.4, duration: 0.07 }, 0.95).to(k.pose, { light: 0.4, duration: 0.4 }, 1.03).to(k.pose, { squash: 0.03, duration: 0.07, yoyo: true, repeat: 1 }, 0.95).call(() => k.fx.hop(k.fx.card(...here(k))), [], 0.95);
    k.to({ ...k.rest, turn: 0 }, 1.35, 0.35); show(k, 1.6); tl.set(c.story, { travel: 1, sketch: 1 }, 1.61).to(c, { a: 1, duration: 0.6, ease: "back.out(1.5)" }, 1.65).to(c.story, { fill: 1, duration: 1.3 }, 1.8); hide(k, 4.8); back(k, 4.9);
  },
  "balloon-release"(k) {
    show(k, 0.1); k.tl.to(k.craft, { a: 1, duration: 1, ease: "back.out(1.4)" }, 0.5).call(() => k.fx.balloons(k.fx.button(...here(k)), k.place.x, k.place.y - 2.8 * k.place.u), [], 0.6); if (k.dir) k.to(reach(k.dir, k.dir * 0.6, 1.7, 0.2), 0.6, 0.5, "back.out(1.6)"); k.jump(1.2, 0.2); k.to({ smile: 1, light: 1 }, 1.2, 0.3); hide(k, 4.2); back(k, 4.3);
  },
  "gear-fit"(k) {
    show(k, 0.1); k.tl.to(k.craft, { a: 1, duration: 0.5, ease: "bounce.out" }, 0.9).to(k.craft, { b: 1, duration: 2.6, ease: "power1.inOut" }, 1.5).to(k.pose, { squash: 0.05, duration: 0.09, yoyo: true, repeat: 1 }, 1.15); k.to({ headX: 0.13, smile: 1 }, 1.7, 0.25); k.to({ headX: 0 }, 2, 0.3); hide(k, 4.3); back(k, 4.4);
  },
  "resize-card"(k) {
    const d = k.dir; show(k, 0.1); k.tl.to(k.craft, { b: 1, duration: 0.8, ease: "power2.inOut" }, 0.7).to(k.craft, { a: 1, duration: 0.8, ease: "back.out(1.6)" }, 1.6).to(k.craft, { a: 0.7, duration: 0.4, ease: "power2.inOut" }, 2.6).to(k.craft, { a: 1, duration: 0.5, ease: "back.out(2)" }, 3.05);
    if (d) { k.to({ ...reach(d, d * 0.72, 0.85, 0.5), propX: d * 0.75, propY: 0.22, propZ: 0.05 }, 0.3, 0.3); k.to({ ...reach(d, d * 0.8, 1.2, 0.45), propY: 0.5 }, 0.7, 0.8, "power2.inOut"); k.to({ ...reach(d, d * 0.95, 1.35, 0.4), propX: d * 0.92, propY: 0.66 }, 1.6, 0.7, "back.out(1.4)"); } k.to({ smile: 1, headZ: 0.06 }, 2, 0.4); hide(k, 4.3); back(k, 4.4);
  },
  "link-screens"(k) {
    show(k, 0.1); k.tl.to(k.craft, { a: 1, duration: 2.1, ease: "none" }, 0.7); if (k.dir) [0.7, 1.4, 2.1].forEach((t, i) => k.to(reach(k.dir!, k.dir! * [0.7, 0.92, 0.75][i], [1.35, 1.35, 0.95][i], 0.4), t, 0.5)); k.to({ smile: 1, light: 1 }, 2.7, 0.3); k.jump(2.8, 0.16); hide(k, 4.4); back(k, 4.5);
  },
  "raise-charts"(k) {
    show(k, 0.1); if (k.dir) { k.to(reach(k.dir, k.dir * 0.75, 0.75, 0.45), 0.5, 0.25); k.to(reach(k.dir, k.dir * 0.72, 1.6, 0.3), 0.8, 1.5, "power1.inOut"); } k.tl.to(k.craft, { a: 1, duration: 1.7, ease: "power1.inOut" }, 0.8); k.to({ headX: -0.1, smile: 1 }, 1.2, 0.6); k.to({ headX: 0, light: 1 }, 2.5, 0.3); hide(k, 4.3); back(k, 4.4);
  },
  "gift-surprise"(k) {
    const { tl, craft: c } = k; k.to({ headX: 0.14 }, 0, 0.3); tl.to(k.pose, { propSpin: 0.14, duration: 0.09, ease: "sine.inOut", yoyo: true, repeat: 9 }, 0.2);
    tl.call(() => { Object.assign(c, { a: 0, b: 0, ix: 0, iy: 0.86, iz: 0.62, is: 0.9, ir: 0 }); }, [], 1).fromTo(c, { item: 0 }, { item: 1, duration: 0.05, immediateRender: false, overwrite: "auto" }, 1.05).to(c, { a: 1, duration: 0.9, ease: "elastic.out(1.1,0.4)" }, 1.1);
    tl.call(() => confetti(k.place.x, k.place.y - 1.6 * k.place.u, k.colors, k.solids, 34), [], 1.1); k.to({ headX: -0.2, squash: 0.06, smile: 1, light: 1, step: -0.12 }, 1.1, 0.2, "power3.out"); k.to({ squash: 0, step: 0, headZ: 0.08 }, 1.4, 0.4); tl.to(c, { a: 0, duration: 0.35, ease: "power2.in" }, 3.7); hide(k, 4); back(k, 4);
  },
};
