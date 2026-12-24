import { describe, expect, it } from "vitest";
import { STAGES } from "@/data/process";
import { HAND_SIZE, landedAt, placeOf, stageAt, STICKERS, timeOf, travel } from "./plan";

describe("seven steps in one hand", () => {
  it("has a sticker for every step, in order", () => { expect(STICKERS.map((s) => s.word)).toEqual(STAGES.map((s) => s.title)); });
  it("visits every stage in order while scrolling, and one stage never lacks its sticker", () => { let last = 0; for (let p = 0; p <= 1; p += 0.001) { const s = stageAt(p); expect(s - last === 0 || s - last === 1).toBe(true); last = s; } expect(last).toBe(8); for (let k = 0; k <= 8; k++) { expect(landedAt(timeOf(k))).toBe(Math.min(7, k)); if (k) expect(stageAt(placeOf(k))).toBe(k); } });
  it("never makes anyone wait long", () => { expect(travel(0, timeOf(8))).toBeLessThan(2.4); expect(travel(timeOf(3), timeOf(4))).toBeCloseTo(0.9); });
  it("keeps the stickers on the picture and apart from each other", () => {
    const boxes = STICKERS.map((s) => { const w = s.w, h = ((s.w * HAND_SIZE.w) / HAND_SIZE.h) * (s.box[1] / s.box[0]); return [s.x - w / 2, s.y - h / 2, s.x + w / 2, s.y + h / 2]; });
    boxes.forEach((a, i) => { expect(a[0]).toBeGreaterThan(0); expect(a[2]).toBeLessThan(100); expect(a[1]).toBeGreaterThan(0); boxes.slice(i + 1).forEach((b, k) => expect(a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], `${i + 1} and ${i + k + 2}`).toBe(false)); });
  });
});
