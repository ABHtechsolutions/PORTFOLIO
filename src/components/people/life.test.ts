import { describe, expect, it } from "vitest";
import { ease, Life, mouthAt, speech, type Habit } from "./life";

const ALL: Habit[] = ["hair", "watch", "glasses", "stretch", "fold", "chin", "prop"];
describe("life", () => {
  it("moves with a small lead-in and a soft settle, and never jumps", () => { expect(Math.min(...[0.03, 0.06, 0.1].map((t) => ease(t, 1)))).toBeLessThan(0); expect(ease(1, 1)).toBe(1); let last = 0; for (let t = 0; t < 3.2; t += 1 / 60) { const v = ease(t, 1.5); expect(Math.abs(v - last)).toBeLessThan(0.13); last = v; } expect(ease(9, 1)).toBe(0); });
  it("shows many feelings and habits, never at the same time as somebody else", () => { const run = (seed: number) => { const l = new Life(seed, ALL), seen = new Set<string>(), starts: number[] = []; let on = false; for (let i = 0; i < 60 * 240; i++) { l.update(1 / 60); if (l.habit && !on) { seen.add(l.habit.h); starts.push(i / 60); } on = !!l.habit; } return { seen, starts }; }; const a = run(0.4), b = run(1.1); expect(a.seen.size).toBeGreaterThan(4); expect(a.starts.length).toBeGreaterThan(9); expect(a.starts.filter((s) => b.starts.some((q) => Math.abs(q - s) < 0.05)).length).toBeLessThan(2); });
  it("lets go of a habit when the hands are needed", () => { const l = new Life(2, ["watch"]); let i = 0; while (!l.habit && i++ < 3000) l.update(1 / 60); for (let j = 0; j < 40; j++) l.update(1 / 60); expect(l.habit!.k).toBeGreaterThan(0.5); for (let j = 0; j < 20; j++) l.update(1 / 60, true); expect(l.habit).toBeNull(); });
});
describe("speech", () => {
  it("closes the lips for m, opens for a, rounds for o and rests at a full stop", () => { const s = speech("mao. ma"), at = (i: number) => mouthAt(s, s.at[i]); expect(at(1).open).toBeCloseTo(0); expect(at(2).open).toBeGreaterThan(0.7); expect(at(3).round).toBeGreaterThan(0.6); expect(mouthAt(s, (s.at[4] + s.at[5]) / 2)).toEqual({ open: 0, round: 0, wide: 0 }); expect(mouthAt(s, s.secs + 1).open).toBe(0); });
});
