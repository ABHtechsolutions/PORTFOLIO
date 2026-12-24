"use client";
/* eslint-disable react-hooks/immutability -- the animation state is a mutable object read by the render loop on purpose */

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createPetalMaterial } from "./geometry";
import type { FlowerAnimation } from "./useFlowerAnimation";
import type { PetalKind } from "./geometry";
import { useDispose } from "@/lib/useDispose";

export interface PetalSpec {
  kind: PetalKind;
  position: [number, number, number];
  yaw: number;
  length: number;
  widthMul: number;
  tiltClosed: number;
  tiltOpen: number;
  bendClosed: number;
  bendOpen: number;
  roll: number;
  delay: number;
  win: number;
  seed: number;
  base: THREE.Color;
  tip: THREE.Color;
}

const ease = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * x * (x * (x * 6 - 15) + 10); // smootherstep
};

interface Props {
  spec: PetalSpec;
  geometry: THREE.BufferGeometry;
  anim: FlowerAnimation;
}

export function Petal({ spec, geometry, anim }: Props) {
  const mesh = useRef<THREE.Mesh>(null);
  const { mat, uniforms } = useMemo(() => createPetalMaterial(spec.base, spec.tip, spec.seed, spec.kind), [spec]);
  useDispose(mat);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const p = ease((anim.bloom - spec.delay) / spec.win);
    const t = anim.time;
    const living = 0.4 + p;
    // Outward-facing side of the flower relative to the camera: how much this petal faces the pointer.
    const side = Math.sin(spec.yaw + anim.yaw);
    const closeness = Math.exp(-Math.pow(side - anim.px * 1.3, 2) * 2.5) * anim.hover;

    const tilt =
      spec.tiltClosed + (spec.tiltOpen - spec.tiltClosed) * p +
      Math.sin(t * 0.9 + spec.seed) * 0.014 * p * (anim.reduced ? 0 : 1) +
      closeness * 0.11 * p;
    const bend =
      spec.bendClosed + (spec.bendOpen - spec.bendClosed) * p +
      Math.sin(t * 1.3 + spec.seed * 1.3) * 0.035 * living * (anim.reduced ? 0 : 1) +
      closeness * 0.12 * p;

    m.rotation.set(tilt, 0, spec.roll * p);
    uniforms.uBend.value = bend;
    uniforms.uTime.value = t;
    uniforms.uWind.value = anim.wind * 0.03 * (spec.kind === "leaf" ? 1.6 : 0.4 + p * 0.9);
  });

  return (
    <group position={spec.position} rotation={[0, spec.yaw, 0]}>
      <mesh ref={mesh} geometry={geometry} material={mat} scale={[spec.length * spec.widthMul, spec.length, spec.length]} />
    </group>
  );
}
