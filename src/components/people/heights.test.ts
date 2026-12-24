import { expect, it } from "vitest";
import type * as THREE from "three";
import { CHARACTERS } from "@/components/characters/config";
import { specOf } from "./cast";
import { HEIGHTS } from "./heights";
import { sculptPerson } from "./shape";

it("the hero knows how tall everyone is, hats included", () => {
  for (const c of CHARACTERS) {
    const s = specOf(c, true), tall = s.tall ?? 1; let top = 0, half = 0;
    for (const [, g] of sculptPerson(s, 0.3)) { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { top = Math.max(top, p.getY(i)); if (p.getY(i) > 1.5) half = Math.max(half, Math.abs(p.getX(i))); } }
    expect(HEIGHTS[c.id][1], c.id).toBeCloseTo(tall, 2); expect(Math.abs(HEIGHTS[c.id][0] - top * tall), c.id).toBeLessThan(0.05); expect(Math.abs(HEIGHTS[c.id][2] - half * tall), c.id).toBeLessThan(0.01);
  }
}, 30000);
