import { describe, expect, it } from "vitest";
import { EACH, INTRO, TOTAL, viewAt, viewOf } from "./timeline";
const run = Array.from({ length: 1001 }, (_, i) => viewAt((i / 1000) * TOTAL)), flat = (v: ReturnType<typeof viewAt>) => Object.values(v).flat() as number[];
describe("the four steps while scrolling", () => {
  it("never jumps, so it is smooth in both directions", () => { for (let i = 1; i < run.length; i++) flat(run[i]).forEach((x, k) => expect(Math.abs(x - flat(run[i - 1])[k])).toBeLessThan(0.045)); });
  it("starts light and empty, ends with every card lit and the button", () => { const a = run[0], z = run[1000]; expect([a.night, a.cards, a.go, ...a.fly, ...a.play, ...a.focus]).toEqual(Array(15).fill(0)); expect([z.night, z.cards, z.go, z.all, ...z.fly, ...z.play, ...z.focus]).toEqual(Array(16).fill(1)); });
  it("lights one card at a time", () => { for (let i = 0; i < 4; i++) { const v = viewAt(INTRO + EACH * (i + 0.5)); expect(v.focus.map(Math.round)).toEqual([0, 1, 2, 3].map((k) => Number(k === i))); expect(v.walk).toBeCloseTo(i, 5); } for (const v of run) if (!v.all) expect(v.focus.reduce((a, b) => a + b, 0)).toBeLessThan(1.01); });
  it("has landed every tile before the first card starts", () => { expect(Math.min(...viewAt(INTRO + 0.05).fly)).toBe(1); });
  it("on a phone lights the card in the middle of the screen", () => { const cards = (y: number) => [0, 1, 2, 3].map((i) => ({ top: y + i * 480, height: 450 })); const v = viewOf(780, { top: -1500, height: 780 }, cards(165 - 480), { top: 1700, height: 260 }); expect(v.focus[1]).toBe(1); expect(v.focus[0]).toBeLessThan(0.1); expect(v.play[1]).toBe(1); });
});
