import gsap from "gsap";
import type { CharacterConfig } from "./config";
import { REST, STORY0, type Pose, type Story } from "./rig";

export const restOf = (c: CharacterConfig): Pose => ({ ...REST, ...c.rest });
export const settle = (p: Pose, c: CharacterConfig) => gsap.to(p, { ...restOf(c), duration: 0.7, ease: "power3.out", overwrite: true });

/** Hover greeting: the free hand waves while the other arm shows the prop. */
export function wave(p: Pose, c: CharacterConfig) {
  const R = restOf(c);
  return gsap.timeline()
    .to(p, { armRx: -0.12, armRz: -2.05, elbRx: -0.15, duration: 0.55, ease: "back.out(1.5)" }, 0)
    .to(p, { propX: R.propX + (R.propX ? 0 : 0.11), propY: R.propY + 0.07, propZ: 0.05, propSpin: -0.32, propTilt: c.prop === "plate" ? 0 : 0.1, armLx: R.armLx - 0.1, duration: 0.6, ease: "power3.out" }, 0.08)
    .to(p, { headZ: 0.09, smile: 1, light: 1, duration: 0.5, ease: "power2.out" }, 0.05)
    .to(p, { elbRz: -0.55, duration: 0.24, ease: "sine.inOut", yoyo: true, repeat: 5 }, 0.4);
}

/** The six-second story: idea, concept, design, launch. */
export function storyTimeline(p: Pose, s: Story, c: CharacterConfig, onStep: (i: number) => void) {
  const E = "power2.inOut", R = restOf(c);
  const tl = gsap.timeline()
    .set(s, { ...STORY0 }, 0).to(p, { ...R, step: 0.35, duration: 0.6, ease: "power3.out" }, 0)
    .call(onStep, [0], 0.2).to(s, { bulb: 1, duration: 0.7, ease: "back.out(2.4)" }, 0.3).to(p, { headX: -0.2, smile: 0.7, light: 0.6, duration: 0.6, ease: "power2.out" }, 0.35)
    .call(onStep, [1], 1.5).to(s, { travel: 1, duration: 0.8, ease: E }, 1.5).to(p, { headX: 0, headZ: -0.06, duration: 0.7, ease: E }, 1.6).to(s, { sketch: 1, duration: 1.25, ease: "power1.inOut" }, 1.95)
    .call(onStep, [2], 3.1).to(s, { fill: 1, duration: 1.4, ease: "power1.inOut" }, 3.1).to(p, { propY: R.propY + 0.05, smile: 1, duration: 0.6, ease: E }, 3.3)
    .call(onStep, [3], 4.6).to(s, { glow: 1, duration: 0.7, ease: "back.out(2)" }, 4.6)
    .to(p, { squash: 0.09, duration: 0.18, ease: "power2.in" }, 4.55).to(p, { squash: -0.04, jump: 0.3, duration: 0.3, ease: "power2.out" }, 4.73)
    .to(p, { jump: 0, squash: 0.07, duration: 0.26, ease: "power2.in" }, 5.03).to(p, { squash: 0, duration: 0.4, ease: "elastic.out(1,0.5)" }, 5.29)
    .to(p, { armRx: 0, armRz: -2.4, elbRx: -0.25, light: 1, duration: 0.38, ease: "back.out(1.6)" }, 4.7)
    .to(p, { armRx: R.armRx, armRz: R.armRz, elbRx: R.elbRx, duration: 0.42, ease: E }, 5.45);
  if (c.toss) tl
    .to(p, { armLx: 0, armLz: 2.4, elbLx: -0.25, duration: 0.38, ease: "back.out(1.6)" }, 4.7)
    .to(p, { propY: 1.75, propZ: -0.3, propSpin: Math.PI, duration: 0.5, ease: "power2.out" }, 4.72)
    .to(p, { propY: 0, propZ: 0, propSpin: Math.PI * 2, duration: 0.48, ease: "power2.in" }, 5.25)
    .to(p, { armLx: R.armLx, armLz: R.armLz, elbLx: R.elbLx, duration: 0.4, ease: E }, 5.35).set(p, { propSpin: 0 }, 5.8);
  else tl.to(p, { propY: R.propY + 0.12, armLx: R.armLx - 0.18, duration: 0.35, ease: "back.out(1.8)" }, 4.7).to(p, { propY: R.propY, armLx: R.armLx, duration: 0.45, ease: E }, 5.4);
  return tl.call(onStep, [4], 6);
}
