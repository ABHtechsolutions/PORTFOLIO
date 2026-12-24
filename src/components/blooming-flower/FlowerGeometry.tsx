"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildPetalGeometry, type PetalShape } from "./geometry";
import { Petal, type PetalSpec } from "./Petal";
import type { FlowerAnimation } from "./useFlowerAnimation";
import type { ResolvedFlowerProps } from "./types";
import { useDispose } from "@/lib/useDispose";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

const PETAL_SHAPES: PetalShape[] = [
  { kind: "petal", widthRatio: 0.95, pointiness: 0.04, ruffle: 0.16, cup: 0.7, phase: 0.4, skew: 0.15, thickness: 0.012 },
  { kind: "petal", widthRatio: 0.88, pointiness: 0.1, ruffle: 0.12, cup: 0.85, phase: 2.1, skew: -0.2, thickness: 0.011 },
  { kind: "petal", widthRatio: 1.02, pointiness: 0.0, ruffle: 0.2, cup: 0.6, phase: 4.2, skew: 0.3, thickness: 0.013 },
];
const SEPAL_SHAPE: PetalShape = { kind: "sepal", widthRatio: 0.4, pointiness: 0.75, ruffle: 0, cup: 0.6, phase: 0, skew: 0, thickness: 0.01 };
const LEAF_SHAPE: PetalShape = { kind: "leaf", widthRatio: 0.5, pointiness: 0.7, ruffle: 0.4, cup: 0.45, phase: 1, skew: 0.2, thickness: 0.008 };

interface Props {
  config: ResolvedFlowerProps;
  anim: FlowerAnimation;
}

export function FlowerGeometry({ config, anim }: Props) {
  const { petalColor, centerColor, stemColor, petalCount, petalLayers } = config;

  // Geometries are built once per flower and disposed on unmount.
  const geos = useMemo(
    () => ({
      petals: PETAL_SHAPES.map((s) => buildPetalGeometry(s)),
      sepal: buildPetalGeometry(SEPAL_SHAPE, 18, 8),
      leaf: buildPetalGeometry(LEAF_SHAPE, 34, 16),
      dispose() { [...this.petals, this.sepal, this.leaf].forEach((g) => g.dispose()); },
    }),
    [],
  );
  useDispose(geos);

  const { petals, sepals, leaves } = useMemo(() => {
    const r = rng(20260);
    const base = new THREE.Color(petalColor);
    const hsl = { h: 0, s: 0, l: 0 };
    base.getHSL(hsl);
    const stem = new THREE.Color(stemColor);
    const sh = { h: 0, s: 0, l: 0 };
    stem.getHSL(sh);

    const layers = Math.max(2, Math.min(6, Math.round(petalLayers)));
    const petalsOut: { spec: PetalSpec; variant: number }[] = [];
    for (let i = 0; i < layers; i++) {
      const f = layers === 1 ? 0 : i / (layers - 1);
      const count = Math.max(5, Math.round(petalCount) + i * 2);
      const offset = i * 0.92 + r() * 0.3;
      for (let k = 0; k < count; k++) {
        const jit = (r() - 0.5) * 0.22;
        const az = (k / count) * Math.PI * 2 + offset + jit;
        const c0 = new THREE.Color().setHSL(
          hsl.h + (r() - 0.5) * 0.02 - 0.008,
          clamp01(hsl.s * 1.05),
          clamp01(hsl.l * (0.62 + 0.14 * (1 - f)) + (r() - 0.5) * 0.03),
        );
        const c1 = new THREE.Color().setHSL(
          hsl.h + 0.012 + (r() - 0.5) * 0.015,
          clamp01(hsl.s * (0.9 - 0.12 * f)),
          clamp01(hsl.l + 0.09 - 0.05 * f + (r() - 0.5) * 0.04),
        );
        const radius = lerp(0.12, 0.045, f);
        petalsOut.push({
          variant: Math.floor(r() * 3),
          spec: {
            kind: "petal",
            position: [Math.sin(az) * radius, lerp(-0.06, 0.02, f), Math.cos(az) * radius],
            yaw: az,
            length: lerp(1, 0.5, Math.pow(f, 0.85)) * (0.92 + r() * 0.16),
            widthMul: 0.92 + r() * 0.18,
            tiltClosed: lerp(0.16, 0.05, f) + r() * 0.05,
            tiltOpen: lerp(1.12, 0.36, Math.pow(f, 0.9)) + (r() - 0.5) * 0.18,
            bendClosed: lerp(-0.7, -0.25, f),
            bendOpen: lerp(0.0, 0.2, f) + (r() - 0.5) * 0.12,
            roll: (r() - 0.5) * 0.3,
            delay: f * 0.5 + r() * 0.06,
            win: 0.42,
            seed: r() * 100,
            base: c0,
            tip: c1,
          },
        });
      }
    }

    const sepalsOut: PetalSpec[] = [];
    const sb = new THREE.Color().setHSL(sh.h, sh.s, sh.l * 0.7);
    const st = new THREE.Color().setHSL(sh.h, sh.s, sh.l * 1.1);
    for (let k = 0; k < 6; k++) {
      const az = (k / 6) * Math.PI * 2 + 0.3 + (r() - 0.5) * 0.2;
      sepalsOut.push({
        kind: "sepal",
        position: [Math.sin(az) * 0.1, -0.1, Math.cos(az) * 0.1],
        yaw: az,
        length: 0.46 + r() * 0.1,
        widthMul: 1,
        tiltClosed: 0.2,
        tiltOpen: 1.55 + (r() - 0.5) * 0.3,
        bendClosed: -0.2,
        bendOpen: 0.7,
        roll: 0,
        delay: 0,
        win: 0.45,
        seed: r() * 100,
        base: sb,
        tip: st,
      });
    }

    const leavesOut: PetalSpec[] = [];
    const lb = new THREE.Color().setHSL(sh.h, sh.s, sh.l * 0.6);
    const lt = new THREE.Color().setHSL(sh.h + 0.01, sh.s * 0.95, sh.l * 1.15);
    [
      { y: -1.25, az: 1.1, len: 1.15 },
      { y: -1.8, az: 4.1, len: 1.35 },
    ].forEach((l, i) =>
      leavesOut.push({
        kind: "leaf",
        position: [Math.sin(l.az) * 0.045, l.y, Math.cos(l.az) * 0.045],
        yaw: l.az,
        length: l.len,
        widthMul: 1,
        tiltClosed: 0.35,
        tiltOpen: 1.0 + i * 0.1,
        bendClosed: -0.25,
        bendOpen: 0.85,
        roll: 0,
        delay: 0,
        win: 0.6,
        seed: 40 + i * 13,
        base: lb,
        tip: lt,
      }),
    );
    return { petals: petalsOut, sepals: sepalsOut, leaves: leavesOut };
  }, [petalColor, stemColor, petalCount, petalLayers]);

  // Stem
  const stemGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.08, 0),
      new THREE.Vector3(0.02, -0.7, 0.03),
      new THREE.Vector3(-0.05, -1.5, 0),
      new THREE.Vector3(0.05, -2.6, -0.03),
      new THREE.Vector3(0, -4.2, 0),
    ]);
    return new THREE.TubeGeometry(curve, 72, 0.042, 10, false);
  }, []);
  useDispose(stemGeo);

  // Stamens: instanced filaments + anthers
  const fil = useRef<THREE.InstancedMesh>(null);
  const ant = useRef<THREE.InstancedMesh>(null);
  const stamenGroup = useRef<THREE.Group>(null);
  const STAMENS = 44;
  useLayoutEffect(() => {
    const r = rng(77);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const sc = new THREE.Vector3();
    for (let i = 0; i < STAMENS; i++) {
      const az = r() * Math.PI * 2;
      const lean = 0.12 + r() * 0.5;
      const len = 0.26 + r() * 0.2;
      e.set(lean, az, 0, "YXZ");
      q.setFromEuler(e);
      sc.set(1, len, 1);
      m.compose(new THREE.Vector3(Math.sin(az) * 0.03, 0.0, Math.cos(az) * 0.03), q, sc);
      fil.current?.setMatrixAt(i, m);
      const tip = new THREE.Vector3(0, len, 0).applyQuaternion(q).add(new THREE.Vector3(Math.sin(az) * 0.03, 0, Math.cos(az) * 0.03));
      m.compose(tip, q, new THREE.Vector3(1, 1.6 + r(), 1));
      ant.current?.setMatrixAt(i, m);
    }
    if (fil.current) fil.current.instanceMatrix.needsUpdate = true;
    if (ant.current) ant.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(() => {
    const g = stamenGroup.current;
    if (!g) return;
    const p = Math.min(1, Math.max(0, (anim.bloom - 0.35) / 0.55));
    const s = 0.12 + 0.88 * p * p * (3 - 2 * p);
    g.scale.setScalar(s);
    g.visible = anim.bloom > 0.3;
  });

  return (
    <group>
      <mesh geometry={stemGeo}>
        <meshStandardMaterial color={stemColor} roughness={0.6} metalness={0} />
      </mesh>

      {leaves.map((s, i) => (
        <Petal key={`l${i}`} spec={s} geometry={geos.leaf} anim={anim} />
      ))}

      {/* receptacle */}
      <mesh position={[0, -0.1, 0]} scale={[0.15, 0.17, 0.15]}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color={stemColor} roughness={0.55} />
      </mesh>
      {sepals.map((s, i) => (
        <Petal key={`s${i}`} spec={s} geometry={geos.sepal} anim={anim} />
      ))}

      {petals.map((p, i) => (
        <Petal key={`p${i}`} spec={p.spec} geometry={geos.petals[p.variant]} anim={anim} />
      ))}

      <group ref={stamenGroup} position={[0, 0.02, 0]}>
        <instancedMesh ref={fil} args={[undefined, undefined, STAMENS]}>
          <cylinderGeometry args={[0.006, 0.008, 1, 5]} />
          <meshStandardMaterial color={centerColor} roughness={0.5} />
        </instancedMesh>
        <instancedMesh ref={ant} args={[undefined, undefined, STAMENS]}>
          <sphereGeometry args={[0.022, 8, 6]} />
          <meshStandardMaterial color={centerColor} roughness={0.45} emissive={centerColor} emissiveIntensity={0.12} />
        </instancedMesh>
      </group>
    </group>
  );
}
