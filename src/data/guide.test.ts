import { describe, expect, it } from "vitest";
import { GUIDES } from "./guide";
import { SERVICES } from "./services";
import { PROJECTS } from "./projects";

describe("guides", () => {
  for (const g of Object.values(GUIDES)) {
    it(`${g.id}: every line is under 10 words and used once`, () => {
      const lines = [...Object.values(g.greet), ...Object.values(g.zones), ...Object.values(g.form), ...g.tips];
      lines.forEach((l) => expect(l.split(/\s+/).length, l).toBeLessThan(10));
      expect(new Set(lines).size).toBe(lines.length);
    });
    it(`${g.id}: points at a real service and project`, () => {
      expect(SERVICES.some((s) => s.slug === g.service)).toBe(true); expect(PROJECTS.some((p) => p.slug === g.project)).toBe(true);
    });
  }
});
