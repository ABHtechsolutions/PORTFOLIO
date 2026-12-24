import { describe, expect, it } from "vitest";
import { around, boxOf, even, inkAt, lengthOf, longest, N, read, runDown, shift, wayOf } from "./ink";
import { SCRIBBLES } from "./scribbles";
const BOX = { x: 500, y: 300, w: 420, h: 280 };
describe("the scribble", () => {
  it("knows twenty of them", () => expect(SCRIBBLES).toHaveLength(20));
  for (const s of SCRIBBLES) it(`turns a ${s.name} into a frame`, () => {
    const kind = read(s.strokes); if (s.kind) expect(kind).toBe(s.kind); expect(["store", "business", "app", "page"]).toContain(kind);
    const main = longest(s.strokes), way = wayOf(main, around(BOX, 16)), start = shift(way, 0, 1, []), end = shift(way, 1, 1, []), raw = even(main);
    start.forEach((p, i) => { expect(Math.abs(p.x - raw[i].x) + Math.abs(p.y - raw[i].y)).toBeLessThan(0.01); }); const b = boxOf(end); expect(b.x).toBeCloseTo(500, 0); expect(b.w).toBeCloseTo(420, 0); expect(b.h).toBeCloseTo(280, 0); expect(Math.hypot(end[0].x - end[N - 1].x, end[0].y - end[N - 1].y)).toBeLessThan(8);
    // one continuous movement: no point ever jumps
    let last = shift(way, 0, 0, []).map((p) => ({ ...p })); for (let f = 1; f <= 138; f++) { const now = shift(way, f / 138, f / 60, []); now.forEach((p, i) => { expect(Number.isFinite(p.x + p.y + p.w)).toBe(true); expect(Math.hypot(p.x - last[i].x, p.y - last[i].y)).toBeLessThan(60); }); last = now.map((p) => ({ ...p })); }
    const road = even([{ x: 600, y: 500, w: 5 }, { x: 700, y: 950, w: 5 }]); expect(lengthOf(runDown(end, road, 1))).toBeCloseTo(lengthOf(road), 0);
  });
  it("is thinner when fast", () => { expect(inkAt(4, 9)).toBeLessThan(inkAt(0.2, 9)); });
});
