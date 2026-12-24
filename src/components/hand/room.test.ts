import { describe, expect, it } from "vitest";
import { anywhere, bounce, halfOf, inside, isClear, nearest, unbounce, type Box } from "./room";

const area: Box = { l: 8, t: 70, r: 1000, b: 700 }, text: Box = { l: 60, t: 200, r: 560, b: 480 }, s = { w: 70, h: 40 };
let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
describe("loose stickers", () => {
  it("keeps a sticker on the stage", () => { expect(inside({ x: -50, y: 9999 }, s, area)).toEqual({ x: 78, y: 660 }); expect(halfOf(100, 50, 90).w).toBeCloseTo(25); });
  it("slides off the text to the nearest clear place", () => { const p = nearest({ x: 540, y: 300 }, s, area, [text])!; expect(isClear(p, s, [text])).toBe(true); expect(p.x).toBeCloseTo(631); expect(p.y).toBe(300); });
  it("leaves a clear place alone and says when there is none", () => { expect(nearest({ x: 800, y: 300 }, s, area, [text])).toEqual({ x: 800, y: 300 }); expect(nearest({ x: 800, y: 300 }, s, area, [area])).toBeNull(); });
  it("finds random places that are clear and inside", () => { for (let i = 0; i < 200; i++) { const p = anywhere(s, area, [text], [{ l: 600, t: 80, r: 800, b: 300 }], rand)!; expect(isClear(p, s, [text])).toBe(true); expect(inside(p, s, area)).toEqual(p); } });
  it("bounces between two walls and lands where it should", () => { expect(bounce(120, 0, 100)).toBe(80); expect(bounce(-30, 0, 100)).toBe(30); expect(bounce(230, 0, 100)).toBe(30); for (const v of [-260, -40, 50, 170, 420]) { const u = unbounce(35, v, 0, 100); expect(bounce(u, 0, 100)).toBeCloseTo(35); expect(Math.abs(u - v)).toBeLessThanOrEqual(100); } });
});
