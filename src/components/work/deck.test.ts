import { describe, expect, it } from "vitest";
import { Deck } from "./deck";
const run = (d: Deck, s: number, each?: () => void) => { for (let i = 0; i < s * 60; i++) { d.step(1 / 60); each?.(); } };
describe("the cards on the desk", () => {
  it("takes about 0.9 seconds and stops exactly in the centre", () => { const d = new Deck(4); d.go(1); let t = 0; while (d.at !== 1) { d.step(1 / 60); t += 1 / 60; } expect(t).toBeGreaterThan(0.8); expect(t).toBeLessThan(1.05); expect([0, 1, 2, 3].map((i) => d.place(i))).toEqual([-1, 0, 1, 1]); });
  it("never skips a card while scrolling fast", () => { const d = new Deck(4), seen = new Set<number>(); d.go(3); run(d, 5, () => { if (!d.pair) seen.add(d.at); }); expect([...seen]).toEqual([1, 2, 3]); });
  it("goes straight to a picked card", () => { const d = new Deck(4); d.go(3, true); run(d, 0.3); expect(d.pair).toEqual([0, 3]); run(d, 1); expect(d.at).toBe(3); });
  it("survives a change of mind at any moment", () => {
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, d = new Deck(4); let last = [0, 1, 2, 3].map((i) => d.place(i));
    for (let i = 0; i < 60 * 120; i++) { if (rnd() < 0.05) d.go(Math.floor(rnd() * 4), rnd() < 0.3); d.step(1 / 60); const now = [0, 1, 2, 3].map((k) => d.place(k)); now.forEach((v, k) => { if (Math.abs(v) < 1 && Math.abs(last[k]) < 1) expect(Math.abs(v - last[k])).toBeLessThan(0.09); }); expect(now.filter((v) => Math.abs(v) < 1).length).toBeLessThanOrEqual(2); last = now; }
    run(d, 6); expect(d.pair).toBeNull(); expect(d.place(d.goal)).toBe(0);
  });
  it("is the exact reverse on the way back", () => { const a = new Deck(4), b = new Deck(4); a.pair = [0, 1]; b.pair = [0, 1]; a.goal = 1; b.goal = 0; a.q = b.q = 0.4; expect(a.place(0)).toBe(b.place(0)); expect(a.place(1)).toBe(b.place(1)); });
});
