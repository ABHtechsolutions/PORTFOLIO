import { expect, it } from "vitest";
import { corners, route, smooth } from "./line";
it("goes through its points", () => expect(smooth([[0, 0], [10, 5], [20, 0]])).toMatch(/^M0\.0 0\.0C.* 10\.0 5\.0C.* 20\.0 0\.0$/));
it("keeps the window on the screen at every width", () => { for (const width of [360, 390, 768, 1440, 1920]) { const phone = width < 900, w = phone ? width * 1.1 : width * 0.6, r = route({ tag: { x: 20, y: 200, w: 100, h: 50 }, gap: 330, go: { x: 20, y: 400, w: 200, h: 48 }, man: { x: width - w + (phone ? 10 : 0), y: phone ? 480 : 60, w, h: w / 1.18 }, width, height: 900, phone }); expect(r.win.x + r.win.w).toBeLessThan(width); expect(r.win.w).toBeGreaterThan(60); expect(r.line).not.toContain("NaN"); } });
it("rounds a corner without leaving the way", () => expect(corners([[0, 0], [0, 100], [100, 100]], 20)).toBe("M0.0 0.0L0.0 80.0Q0.0 100.0 20.0 100.0L100.0 100.0"));
