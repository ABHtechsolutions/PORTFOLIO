import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { getCharacter } from "@/components/characters/config";
import { specOf } from "@/components/people/cast";
import { lay } from "@/components/people/pose";
import { AUDIENCES } from "@/data/audiences";
import { castFor, SLOTS } from "./friends";
import { makePerson } from "@/components/people/person";

vi.mock("@/components/people/paint", () => ({ makePaint: () => new Proxy({ textures: [] }, { get: (t, k) => (k === "textures" ? [] : new THREE.MeshBasicMaterial()) }) }));

describe("the group in the footer", () => {
  it("always shows five different people, with the visitor's own character pointing", () => { for (const a of AUDIENCES) { const c = castFor(a.id); expect(new Set(c).size).toBe(5); expect(c[SLOTS.findIndex((s) => s.id === "point")]).toBe(a.id); } expect(castFor(undefined)).toEqual(SLOTS.map((s) => s.who)); });
  it("lets hands and feet arrive where the pose wants them, without stretching anybody", () => {
    const p = makePerson(specOf(getCharacter("startup"), true), 0.2), frame = new THREE.Group(); frame.add(p.root);
    for (const s of SLOTS) { lay(p, frame, s.body); frame.updateMatrixWorld(true); for (const [bone, to] of [["handL", s.body.L.to], ["footL", s.body.footL.to], ["footR", s.body.footR.to], ...(s.id === "point" ? [] : [["handR", s.body.R.to]])] as const) expect(p.bone[bone as "handL"].getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(...(to as [number, number, number]))), `${s.id} ${bone}`).toBeLessThan(0.05); }
  });
});
