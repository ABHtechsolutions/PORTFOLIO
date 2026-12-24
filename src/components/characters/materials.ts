"use client";
import { useMemo } from "react";
import * as THREE from "three";
import type { CharacterConfig } from "./config";
import { useDispose } from "@/lib/useDispose";

export function useMaterials(c: CharacterConfig) {
  const m = useMemo(() => {
    const matte = (color: string, sheen = 0.25) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.8, sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#fff"), 0.5) });
    const gloss = (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.12 });
    const cloth = matte(c.accent); cloth.side = THREE.DoubleSide;
    const pocket = matte(c.accentDark); pocket.side = THREE.DoubleSide;
    const jacket = matte(c.jacket ?? c.accent); jacket.side = THREE.DoubleSide;
    const lining = matte("#" + new THREE.Color(c.jacket ?? c.accentDark).multiplyScalar(0.8).getHexString()); lining.side = THREE.DoubleSide;
    const deep = "#" + new THREE.Color(c.skin).multiplyScalar(0.86).getHexString();
    return {
      skin: matte(c.skin, 0.35), skinDeep: matte(deep), hair: new THREE.MeshPhysicalMaterial({ color: c.hair.color, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.45 }),
      shirt: matte(c.shirt), jacket, lining, trousers: matte(c.trousers), shoes: matte(c.shoes), cloth, pocket, accent: gloss(c.accent), trim: gloss(c.accentDark), sole: gloss(c.sole),
      eye: gloss("#1B1412"), shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }), line: matte("#6B2F22", 0), white: matte("#FFFDF8"), dark: gloss("#2A2D35"), steel: new THREE.MeshPhysicalMaterial({ color: "#D9DCE2", roughness: 0.32, metalness: 0.55 }),
      blush: new THREE.MeshStandardMaterial({ color: c.blush, roughness: 1, transparent: true, opacity: 0.42, depthWrite: false }),
      card: matte("#D8A873"), label: matte("#FFF9EF"), green: matte("#7FA65A"), food: gloss("#E2A24C"), screen: new THREE.MeshStandardMaterial({ color: "#FFFFFF", emissive: c.accent, emissiveIntensity: 0.35, roughness: 0.4 }),
    };
  }, [c]);
  useDispose(m);
  return m;
}
export type Mats = ReturnType<typeof useMaterials>;
export type V3 = [number, number, number];
export const v3 = (v: THREE.Vector3): V3 => [v.x, v.y, v.z];

/** Builds geometries once and frees them on unmount. */
export function useGeo<T extends Record<string, THREE.BufferGeometry>>(make: () => T, key: unknown) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the real dependency; `make` is a new closure each render
  const g = useMemo(() => make(), [key]);
  useDispose(g);
  return g;
}
