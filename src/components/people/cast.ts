import type { CharacterConfig } from "@/components/characters/config";
import * as THREE from "three";
import type { Face } from "./head";
import { SHOP, type PersonSpec } from "./person";

type Tune = { face?: Partial<Face>; tall?: number; iris?: [string, string, string]; lash?: number; freckles?: number };
const BROWN: [string, string, string] = ["#c07a38", "#6e3a18", "#2a1208"], GREEN: [string, string, string] = ["#a9c46a", "#4f7a36", "#1c3014"], BLUE: [string, string, string] = ["#9ccbe8", "#3f7fae", "#14304a"], GREY: [string, string, string] = ["#c4ccd0", "#6b7c86", "#26313a"];
/** What makes each face different. Everyone shares the same skeleton. */
const TUNE: Record<string, Tune> = {
  restaurant: { face: { width: 1.05, jaw: 0.24, nose: 1.25, cheek: 1.3 }, tall: 1.02, lash: 0.3 }, college: { face: { width: 0.98, jaw: 0.34 }, tall: 0.97, lash: 0.5 }, startup: { face: { jaw: 0.37, nose: 0.85 }, tall: 0.98, iris: GREEN, freckles: 40 }, doctor: { face: { width: 0.97, jaw: 0.36 }, tall: 1.03 },
  teacher: { face: { width: 1.02, jaw: 0.27, nose: 1.3 }, tall: 1.0, iris: GREY, lash: 0.2 }, trainer: { face: { jaw: 0.35, cheek: 0.9 }, tall: 1.05 }, salon: { face: { jaw: 0.35, cheek: 1.2 }, iris: GREEN, freckles: 20 }, fashion: { face: { width: 0.96, jaw: 0.38, nose: 0.9 }, tall: 1.05 },
  "real-estate": { face: { width: 1.03, jaw: 0.22, nose: 1.15 }, tall: 1.06, lash: 0.3 }, travel: { face: { cheek: 1.2 }, iris: BLUE, freckles: 60 }, photographer: { face: { width: 1.01, jaw: 0.27, nose: 1.15 }, tall: 1.04, lash: 0.4 }, events: { face: { jaw: 0.36, cheek: 1.15 }, tall: 0.98 },
  manufacturer: { face: { width: 1.06, jaw: 0.2, nose: 1.3, cheek: 1.2 }, tall: 1.02, lash: 0.2 }, developer: { face: { jaw: 0.25, nose: 1.05 }, tall: 1.04, iris: BLUE, lash: 0.3 }, "ui-designer": { face: { jaw: 0.35 }, tall: 0.96 }, "it-company": { face: { width: 1.0, jaw: 0.26, nose: 1.1 }, tall: 1.03, lash: 0.3 }, data: { face: { width: 0.98, jaw: 0.36 }, tall: 1.0 }, other: { face: { jaw: 0.32, cheek: 1.2 }, tall: 0.95, iris: GREEN, freckles: 80, lash: 0.5 },
};
/** White cloth is never pure white, so its folds stay visible in the light. */
const cloth = (c: string) => { const q = new THREE.Color(c), l = Math.min(q.r, q.g, q.b); return l > 0.7 ? hex(q.multiplyScalar(0.84)) : c; };
const hex = (c: THREE.Color) => `#${c.getHexString()}`, by = (c: string, k: number) => hex(new THREE.Color(c).multiplyScalar(k)), to = (a: string, b: string, k: number) => hex(new THREE.Color(a).lerp(new THREE.Color(b), k));

/** Turns a visitor type into a person: colours from its settings, a face of its own. `roam` people walk around with their hands free. */
export function specOf(c: CharacterConfig, roam: boolean): PersonSpec {
  const t = TUNE[c.id] ?? {}, open = c.outfit !== "vest" && c.jacket ? c.jacket : undefined;
  if (c.id === "shop-owner") return { ...SHOP, cast: c, bag: true, carrier: roam, tall: 1 };
  return {
    id: c.id, cast: c, bag: false, carrier: false, tall: t.tall ?? 1, look: { skin: by(c.skin, 0.84), freckles: t.freckles ?? 0, iris: t.iris ?? BROWN }, face: { width: 1, jaw: 0.33, nose: 1, cheek: 1, ...t.face }, hair: [by(c.hair.color, 0.72), to(c.hair.color, "#D99A62", 0.34)], lip: to(by(c.skin, 0.84), "#B0323F", (t.lash ?? 1) > 0.6 ? 0.62 : 0.4), brow: by(c.hair.color, 0.6), lash: t.lash ?? 1,
    outfit: { shirt: cloth(c.shirt), stripe: cloth(c.shirt), apron: c.accent, trim: to(c.accent, "#FFFFFF", 0.6), trousers: c.trousers, shoe: c.shoes, sole: c.shoes === "#FFFFFF" || c.shoes === "#FFF8EC" ? "#FFFFFF" : "#EFE6D8", lace: c.shoes === "#FFFFFF" ? "#FFFFFF" : "#F3EADB", sock: to(c.accent, "#FFFFFF", 0.25), sleeve: open && cloth(open), long: c.sleeves === "long", knit: c.outfit === "hoodie", hoops: c.wear?.includes("stripes") ? c.accent : undefined },
  };
}
