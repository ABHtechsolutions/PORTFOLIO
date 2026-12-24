import * as THREE from "three";
import { getCharacter } from "@/components/characters/config";
import { specOf } from "./cast";
import { sculptPerson, type Shape } from "./shape";
import type { Slot } from "./sculpt";

type Part = { slot: Slot; index: Uint16Array | Uint32Array; attrs: [string, Float32Array | Uint16Array, number][]; morphs: Float32Array[] };
type Id = Parameters<typeof getCharacter>[0];
/** Asks the worker for one person after another. Without a worker the same work is done on the page. */
export class Sculptor {
  private w: Worker | null = null; private wait = new Map<string, { ok: (s: Shape) => void; fine: number; roam: boolean }>();
  constructor() {
    try { this.w = new Worker(new URL("./shape.worker.ts", import.meta.url), { type: "module" }); this.w.onmessage = (e: MessageEvent<{ id: string; parts: Part[] }>) => { const j = this.wait.get(e.data.id); this.wait.delete(e.data.id); j?.ok(unpack(e.data.parts)); }; this.w.onerror = () => this.here(); } catch { this.w = null; }
  }
  private here() { this.w?.terminate(); this.w = null; for (const [id, j] of this.wait) j.ok(sculptPerson(specOf(getCharacter(id as Id), j.roam), j.fine)); this.wait.clear(); }
  get(id: string, fine: number, roam = true) { return new Promise<Shape>((ok) => { this.wait.set(id, { ok, fine, roam }); if (this.w) this.w.postMessage({ id, fine, roam }); else this.here(); }); }
  stop() { this.w?.terminate(); this.w = null; this.wait.clear(); }
}
/** One person asked for ahead of time, so the shape is ready when the page wants to show it. Only the last request is kept. */
let early: { key: string; shape: Promise<Shape>; s: Sculptor } | null = null;
const keyOf = (id: string, fine: number, roam: boolean) => `${id} ${fine} ${roam}`;
export function prepare(id: string, fine: number, roam = true) { const key = keyOf(id, fine, roam); if (early?.key === key) return; early?.s.stop(); const s = new Sculptor(), shape = s.get(id, fine, roam); early = { key, shape, s }; void shape.then(() => s.stop()); }
export function prepared(id: string, fine: number, roam: boolean) { if (early?.key !== keyOf(id, fine, roam)) return null; const { shape } = early; early = null; return shape; }
function unpack(parts: Part[]): Shape {
  const out: Shape = new Map();
  for (const p of parts) { const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(p.index, 1)); for (const [n, a, s] of p.attrs) g.setAttribute(n, new THREE.BufferAttribute(a, s)); if (p.morphs.length) { g.morphAttributes.position = p.morphs.map((m) => new THREE.BufferAttribute(m, 3)); g.morphTargetsRelative = true; } out.set(p.slot, g); }
  return out;
}
