import * as THREE from "three";
import type { CharacterConfig } from "@/components/characters/config";
import { buildApron, buildArm, buildBag, buildCarrier, buildHand, buildNeck, buildShirt, buildShoe, buildTrousers, type Outfit } from "./body";
import { buildBun } from "./hair";
import { buildHair } from "./hairstyles";
import { buildHead, type Face } from "./head";
import type { Look } from "./paint";
import { Sculpt, type Slot } from "./sculpt";
import { buildWear } from "./wear";

export type PersonSpec = { id: string; look: Look; face: Face; hair: [string, string]; lip: string; brow: string; lash: number; outfit: Outfit; cast?: CharacterConfig; bag?: boolean; carrier?: boolean; tall?: number };
export type Shape = Map<Slot, THREE.BufferGeometry>;

/** Sculpts every surface of one person. Needs no screen, so it also runs in the worker. */
export function sculptPerson(spec: PersonSpec, fine = 1): Shape {
  const s = new Sculpt(fine), c = (x: string) => new THREE.Color(x), skin = c(spec.look.skin), rel = (x: string) => { const q = c(x); return new THREE.Color(q.r / skin.r, q.g / skin.g, q.b / skin.b); };
  buildHead(s, spec.face, { lip: rel(spec.lip), brow: c(spec.brow), lash: spec.lash }); buildNeck(s); const cast = spec.cast; if (!cast || cast.hair.style === "bun") buildBun(s, spec.face, c(spec.hair[0]), c(spec.hair[1]), c(spec.outfit.apron)); else buildHair(s, cast, spec.face, c(spec.hair[0]), c(spec.hair[1]));
  for (const k of [-1, 1]) { buildArm(s, k, spec.outfit.long); buildHand(s, k, k > 0 ? 1.12 : 0.62, rel("#D9896F")); buildShoe(s, k, spec.outfit); } buildShirt(s, spec.outfit); buildTrousers(s, spec.outfit); if (!cast || cast.outfit === "apron") buildApron(s, spec.outfit); if (spec.bag ?? !cast) buildBag(s, spec.outfit); if (spec.carrier ?? !cast) buildCarrier(s, spec.outfit); if (cast) buildWear(s, cast, spec.face, c(spec.hair[0]), c(spec.hair[1]));
  return s.done();
}
