"use client";
/* eslint-disable react-hooks/immutability -- materials are animated by the render loop on purpose */
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { bulbGeometry, phase, slab, wire, type Story } from "./rig";
import type { Block } from "./screens";
import { useDispose } from "@/lib/useDispose";

/** One block of the page: an outline that draws itself, then a solid that fills in. `i` staggers it. */
function Part({ d, i, n, story, low }: { d: Block; i: number; n: number; story: Story; low: boolean }) {
  const g = useRef<THREE.Group>(null), line = useRef<THREE.Mesh>(null);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: d.color, roughness: d.gloss ? 0.24 : 0.7, clearcoat: d.gloss ? 1 : 0, transparent: true, emissive: d.color, emissiveIntensity: 0 }), [d]);
  const geo = useMemo(() => slab(d.size[0], d.size[1], d.size[2], d.r, low), [d, low]);
  const ink = useMemo(() => new THREE.MeshBasicMaterial({ color: "#2A2522", transparent: true }), []);
  const sketch = useMemo(() => wire(d.size[0], d.size[1], d.r, low), [d, low]);
  useDispose(mat);
  useDispose(ink);
  useDispose(sketch);
  useDispose(geo);
  useFrame(() => {
    const o = (i / n) * 0.6, sk = phase(story.sketch, o, o + 0.4), f = phase(story.fill, o, o + 0.4);
    mat.opacity = f; mat.transparent = f < 0.999; mat.emissiveIntensity = 0.08 + story.glow * 0.24;
    if (g.current) { g.current.visible = f > 0.01; g.current.scale.set(0.9 + f * 0.1, 0.9 + f * 0.1, 0.05 + f * 0.95); }
    if (line.current) { line.current.visible = sk > 0.01 && f < 0.99; sketch.setDrawRange(0, Math.round((sketch.index!.count / 36) * sk) * 36); ink.opacity = 1 - f; }
  });
  return (
    <group position={d.at}>
      <group ref={g} visible={false}><mesh geometry={geo} material={mat} castShadow={i === 0} /></group>
      <mesh ref={line} geometry={sketch} material={ink} position={[0, 0, d.size[2] / 2 + 0.004]} visible={false} />
    </group>
  );
}

/** A website that is sketched, designed and launched. Driven by `story`, from a timeline or from scrolling. */
export function Screen({ blocks, story, still, low, position = [0, 0, 0], tilt = -0.3 }: { blocks: Block[]; story: Story; still: boolean; low: boolean; position?: [number, number, number]; tilt?: number }) {
  const root = useRef<THREE.Group>(null);
  useFrame((st) => {
    const g = root.current; if (!g) return;
    const t = still ? 0 : st.clock.elapsedTime;
    g.visible = story.sketch > 0.001;
    g.position.set(position[0], position[1] + Math.sin(t * 1.1) * 0.03, position[2]);
    g.rotation.set(Math.sin(t * 0.8) * 0.02, tilt + Math.sin(t * 0.7) * 0.03, 0);
    g.scale.setScalar(1 + story.glow * 0.05);
  });
  return <group ref={root} visible={false}>{blocks.map((d, i) => <Part key={i} d={d} i={i} n={blocks.length} story={story} low={low} />)}</group>;
}

/** The idea: a glowing bulb that pops above the head, then flies into the sketch at `to`. */
export function Bulb({ story, still, from, to }: { story: Story; still: boolean; from: [number, number, number]; to: [number, number, number] }) {
  const g = useRef<THREE.Group>(null), halo = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => bulbGeometry(), []);
  useDispose(geo);
  useFrame((st) => {
    if (!g.current) return;
    const k = story.travel, t = still ? 0 : st.clock.elapsedTime, sc = story.bulb * (1 - k * 0.85);
    g.current.visible = sc > 0.01 && k < 0.995;
    g.current.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * 0.22 + Math.sin(t * 2.2) * 0.02, from[2] + (to[2] + 0.15 - from[2]) * k);
    g.current.rotation.set(0, 0, Math.sin(t * 1.8) * 0.06 - k * 0.8); g.current.scale.setScalar(Math.max(0.001, sc));
    halo.current?.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
  });
  return (
    <group ref={g} visible={false}>
      <mesh ref={halo} position={[0, 0.05, -0.05]}><circleGeometry args={[0.36, 40]} /><meshBasicMaterial transparent depthWrite={false} toneMapped={false} map={haloTexture()} /></mesh>
      <mesh geometry={geo}><meshPhysicalMaterial color="#FFD873" emissive="#FFA91E" emissiveIntensity={0.75} roughness={0.15} clearcoat={1} /></mesh>
      <mesh position={[0, -0.18, 0]}><capsuleGeometry args={[0.05, 0.05, 8, 24]} /><meshPhysicalMaterial color="#8A8078" metalness={0.6} roughness={0.35} /></mesh>
    </group>
  );
}

const textures: Record<string, THREE.CanvasTexture> = {};
function radial(key: string, stops: [number, string][]) {
  if (!textures[key]) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
    stops.forEach(([o, s]) => g.addColorStop(o, s)); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    textures[key] = new THREE.CanvasTexture(c); textures[key].colorSpace = THREE.SRGBColorSpace;
  }
  return textures[key];
}
const haloTexture = () => radial("halo", [[0, "rgba(255,190,70,.75)"], [0.5, "rgba(255,190,70,.22)"], [1, "rgba(255,190,70,0)"]]);

/** Soft contact shadow under the feet. One textured disc: far cheaper than rendering a second shadow pass. */
export function Ground({ size = 1.5, strength = 1 }: { size?: number; strength?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.04]} scale={[size, size * 0.72, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={radial("ground", [[0, "rgba(60,38,24,.62)"], [0.45, "rgba(60,38,24,.3)"], [1, "rgba(60,38,24,0)"]])} transparent opacity={strength} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
