"use client";
/* eslint-disable react-hooks/immutability -- the shot, the camera and the walkers are mutable values driven by GSAP and the render loop on purpose */
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Character } from "@/components/characters/Character";
import { Ground } from "@/components/characters/Screen";
import { GL, sharp, Studio } from "@/components/characters/Studio";
import type { Quality } from "@/components/characters/rig";
import { Sculptor } from "@/components/people/sculptor";
import type { Shape } from "@/components/people/shape";
import type { Tier } from "@/lib/gfx";
import { type Roam, type Walker } from "./roam";
import { warmUp } from "@/lib/warmUp";

/** The camera: `u` pixels per unit, tilted by `e`, with the ground point (x, z) shown at (sx, sy) on the screen. `rest` fades everyone but the chosen one. */
export type Shot = { u: number; e: number; x: number; z: number; sx: number; sy: number; rest: number };
export type Live = { need: (i: number) => void };
type Props = { sim: Roam; shot: Shot; tier: Tier; awake: boolean; open: boolean; onLive: (l: Live) => void; onLoad: (v: number) => void; onFrame: (dt: number) => void };
const FINE = [0.2, 0.25, 0.3];

function Person({ w, shape, q, fine, still, shot, sim, onReady }: { w: Walker; shape: Shape; q: Quality; fine: number; still: boolean; shot: Shot; sim: Roam; onReady: () => void }) {
  const g = useRef<THREE.Group>(null), was = useRef(1), dim = useRef(1), mats = useRef<THREE.Material[]>([]), { gl, scene, camera } = useThree(), told = useRef(onReady), warm = useRef(0), invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const o = g.current; if (!o) return; let on = true; const all = new Set<THREE.Material>();
    // every material may fade from the start, so nothing has to be compiled again at the moment of choosing
    o.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (!m) return; x.castShadow = x.receiveShadow = false; if (!all.has(m)) { all.add(m); m.userData.o = m.opacity; const tint = (m as THREE.MeshStandardMaterial).color; if (tint) m.userData.c = tint.clone(); if (!m.transparent) { m.transparent = true; m.userData.solid = true; } } x.renderOrder = m.userData.solid ? 1 : 2; });
    mats.current = [...all]; const ready = told.current; void warmUp(gl, o, camera, scene).then(() => { if (on) { warm.current = 2; invalidate(); ready(); } }); return () => { on = false; };
  }, [gl, scene, camera, invalidate]);
  // `warm`: drawn once far below the picture, so everything is on the graphics card before it is needed
  useFrame(() => {
    const o = g.current; if (!o) return; o.visible = w.mode !== "off" || warm.current > 0; if (!o.visible) return; if (warm.current) { warm.current--; if (w.mode === "off") { o.position.set(0, -500, 0); return; } } o.position.set(w.x, 0, w.z); o.rotation.y = w.yaw; o.scale.setScalar(w.grow); if (Math.abs(w.dim - dim.current) > 0.004) { dim.current = w.dim; for (const m of mats.current) if (m.userData.c && !m.userData.shade) (m as THREE.MeshStandardMaterial).color.copy(m.userData.c as THREE.Color).multiplyScalar(w.dim); }
    const a = w.show * (sim.chosen >= 0 && sim.chosen !== w.i ? shot.rest : 1); if (Math.abs(a - was.current) > 0.003 || (a === 1 && was.current !== 1)) { was.current = a; for (const m of mats.current) m.opacity = (m.userData.o as number) * a; }
  });
  return <group ref={g} visible={w.mode !== "off"}><Character config={w.c} pose={w.pose} q={q} look={w.look} still={still} offset={w.i * 0.7} roam fine={fine} shape={shape} /><Ground size={1} /></group>;
}

function Scene({ sim, shot, tier, awake, open, onLive, onLoad, onFrame }: Props) {
  const [shapes, setShapes] = useState<Record<number, Shape>>({}), cb = useRef({ onLive, onLoad, onFrame }), size = useThree((s) => s.size), gl = useThree((s) => s.gl), setDpr = useThree((s) => s.setDpr), invalidate = useThree((s) => s.invalidate), q = useMemo<Quality>(() => ({ seg: [24, 32, 40][tier], low: true }), [tier]);
  const asked = useRef(new Set<number>()), ready = useRef(new Set<number>()), rate = useRef({ n: 0, t: 0, step: 0 });
  useEffect(() => { cb.current = { onLive, onLoad, onFrame }; });
  // the ones who begin are sculpted in a few workers side by side, and nobody is shown before all of them are ready; the others follow when they are needed
  useEffect(() => {
    let on = true; const team = Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)) }, () => new Sculptor()), mine = asked.current, first = sim.cast.slice(0, sim.f.show); let turn = 0;
    const next = (i: number) => { if (mine.has(i)) return; mine.add(i); void team[turn++ % team.length].get(sim.walkers[i].c.id, FINE[tier]).then((g) => { if (on) setShapes((p) => ({ ...p, [i]: g })); }); };
    cb.current.onLive({ need: next }); cb.current.onLoad(0.12); first.forEach(next); return () => { on = false; team.forEach((s) => s.stop()); mine.clear(); };
  }, [sim, tier]);
  const isReady = (i: number) => { ready.current.add(i); sim.walkers[i].ready = true; const n = ready.current.size, all = sim.f.show; if (n > all) return; if (n < all) cb.current.onLoad(0.12 + (n / all) * 0.86); else { let f = 0; const g = () => { invalidate(); if (++f > 3) cb.current.onLoad(1); else requestAnimationFrame(g); }; g(); } };
  useFrame(({ camera }, raw) => {
    const dt = Math.min(raw, 0.05); cb.current.onFrame(dt); const c = camera as THREE.OrthographicCamera, s = Math.sin(shot.e), k = Math.cos(shot.e), dx = (shot.sx - size.width / 2) / shot.u, dy = (shot.sy - size.height / 2) / shot.u; c.position.set(shot.x - dx, dy * k + s * 60, shot.z - dy * s + k * 60); c.rotation.set(-shot.e, 0, 0); if (c.zoom !== shot.u) { c.zoom = shot.u; c.updateProjectionMatrix(); }
    if (!open || raw > 0.4) return; const r = rate.current; r.n++; r.t += raw; if (r.t < 2) return; const fps = r.n / r.t; r.n = r.t = 0; if (fps < 44 && r.step < 3) { r.step++; setDpr(Math.max(1, gl.getPixelRatio() * 0.8)); } // a slow computer draws fewer pixels
  });
  return <>{Object.entries(shapes).map(([k, g]) => <Person key={k} w={sim.walkers[+k]} shape={g} q={q} fine={FINE[tier]} still={!awake} shot={shot} sim={sim} onReady={() => isReady(+k)} />)}</>;
}

/** Nothing but people, soft light and the spots of shade under their feet. The ground is the page behind it. */
export default function StageCanvas({ run, ...p }: Props & { run: boolean }) {
  return (
    <Canvas orthographic frameloop={!run ? "never" : p.awake ? "always" : "demand"} dpr={sharp()} camera={{ near: 1, far: 140, zoom: 100, position: [0, 20, 60] }} gl={GL} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Studio low /><Scene {...p} />
    </Canvas>
  );
}
