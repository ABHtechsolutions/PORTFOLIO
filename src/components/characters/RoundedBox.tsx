"use client";
import type { ThreeElements } from "@react-three/fiber";
import type * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const made = new Map<string, THREE.BufferGeometry>();
/** One geometry per size, shared by everyone who uses it. */
function shape(w: number, h: number, d: number, radius: number, segments: number) {
  const key = [w, h, d, radius, segments].join(); let g = made.get(key);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, segments, radius); made.set(key, g); }
  return g;
}
type Props = Omit<ThreeElements["mesh"], "args"> & { args: [number, number, number]; radius: number; smoothness?: number };
/** A box with round edges. The one in drei recalculates its shading triangle by triangle, which blocked phones for a third of a second per character. */
export const RoundedBox = ({ args: [w, h, d], radius, smoothness = 4, ...rest }: Props) => <mesh geometry={shape(w, h, d, radius, smoothness)} {...rest} />;
