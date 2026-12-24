import { describe, expect, it } from "vitest";
import { CLICK, hang, stretch } from "./lamp";
import { luminance, MIDDLE } from "./ink";

describe("the bulb", () => {
  it("stretches less and less, but clearly before it clicks", () => { expect(stretch(-5)).toBe(0); expect(stretch(CLICK)).toBeGreaterThan(25); expect(stretch(400)).toBeLessThan(75); expect(stretch(80)).toBeGreaterThan(stretch(40)); });
  it("swings and comes to rest, also on a slow screen", () => { for (const dt of [1 / 120, 1 / 60, 1 / 25]) { let a = 0, v = 60, top = 0, low = 0; for (let t = 0; t < 4; t += dt) { [a, v] = hang(a, v, 0, dt); top = Math.max(top, a); low = Math.min(low, a); } expect(top).toBeGreaterThan(3); expect(low).toBeLessThan(-1); expect(Math.abs(a)).toBeLessThan(0.2); } });
});
describe("ink", () => { it("has the same contrast in black and white at the middle", () => { expect((MIDDLE + 0.05) / 0.05).toBeCloseTo(1.05 / (MIDDLE + 0.05), 1); expect(luminance(255, 255, 255)).toBeCloseTo(1); }); });
