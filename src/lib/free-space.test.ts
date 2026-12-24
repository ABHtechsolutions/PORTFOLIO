import { describe, expect, it } from "vitest";
import { findSpot, hits, type Box } from "./free-space";

const base = { w: 1.7, h: 2.9, sizes: [80, 60, 48], vw: 1440, vh: 900, targetY: 880 };
const boxOf = (s: { x: number; y: number; u: number }): Box => ({ l: s.x - (1.7 * s.u) / 2, r: s.x + (1.7 * s.u) / 2, t: s.y - 2.9 * s.u, b: s.y });

describe("findSpot", () => {
  it("uses the empty side margin next to a centred column", () => {
    const col: Box[] = [{ l: 200, t: 0, r: 1240, b: 900 }], s = findSpot(col, base)!;
    expect(s.u).toBe(80); expect(hits(boxOf(s), col)).toBe(false);
  });
  it("gets smaller when the margin is narrow", () => { const s = findSpot([{ l: 118, t: 0, r: 1440, b: 900 }], base)!; expect(s.u).toBeLessThan(60); });
  it("returns nothing when the screen is full, instead of covering content", () => expect(findSpot([{ l: 0, t: 0, r: 1440, b: 900 }], base)).toBeNull());
});
