"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { FlowerScene } from "./FlowerScene";
import { useFlowerAnimation } from "./useFlowerAnimation";
import { sharp } from "@/lib/gfx";
import { sharedGL } from "@/lib/oneCanvas";
import { DEFAULT_PROPS, type BloomingFlowerProps, type ResolvedFlowerProps } from "./types";

const ROOM = sharedGL({ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function Fallback({ bg, petal, stem }: { bg: string; petal: string; stem: string }) {
  return (
    <svg role="img" aria-label="A flower" viewBox="0 0 200 200" className="h-full w-full" style={{ background: bg }}>
      <path d="M100 110 C98 150 104 175 100 200" stroke={stem} strokeWidth="4" fill="none" />
      {Array.from({ length: 9 }).map((_, i) => (
        <ellipse key={i} cx="100" cy="62" rx="13" ry="34" fill={petal} opacity="0.9" transform={`rotate(${i * 40} 100 100)`} />
      ))}
      <circle cx="100" cy="100" r="9" fill="#f4c04a" />
    </svg>
  );
}

/**
 * Procedural 3D blooming flower. Self-contained: needs three, @react-three/fiber,
 * @react-three/drei and gsap. See README.md.
 */
export function BloomingFlower(props: BloomingFlowerProps) {
  const { className, style, bloomProgress, ...rest } = props;
  const restKey = JSON.stringify(rest);
  const config = useMemo<ResolvedFlowerProps>(
    () => ({ ...DEFAULT_PROPS, ...stripUndefined(JSON.parse(restKey) as typeof rest), bloomProgress }),
    [restKey, bloomProgress],
  );

  const wrap = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(true);
  const [lowPower, setLowPower] = useState(false);

  useEffect(() => {
    // one-time capability detection, only possible in the browser
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(hasWebGL());
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    setLowPower(coarse || (navigator.hardwareConcurrency ?? 8) <= 4);
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const anim = useFlowerAnimation(config, wrap);

  const onMove = (e: PointerEvent) => {
    const r = wrap.current?.getBoundingClientRect();
    if (!r) return;
    anim.pointerMove(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      anim.toggle();
    }
  };

  return (
    <div
      ref={wrap}
      className={className}
      role="img"
      aria-label="A flower that blooms. Click to open or close it."
      tabIndex={config.interactive ? 0 : -1}
      onPointerMove={onMove}
      onPointerLeave={anim.pointerLeave}
      onClick={anim.toggle}
      onKeyDown={onKey}
      style={{ position: "relative", width: "100%", height: "100%", minHeight: 280, background: config.backgroundColor, touchAction: "pan-y", cursor: config.interactive ? "pointer" : "default", outline: "none", ...style }}
    >
      {supported === false && <Fallback bg={config.backgroundColor} petal={config.petalColor} stem={config.stemColor} />}
      {supported && (
        <Canvas
          frameloop={visible ? "always" : "never"}
          dpr={sharp()}
          camera={{ position: [0, 0.15, 5.6], fov: 34, near: 0.1, far: 30 }}
          gl={ROOM}
          style={{ position: "absolute", inset: 0 }}
        >
          <FlowerScene config={config} anim={anim} />
        </Canvas>
      )}
    </div>
  );
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export default BloomingFlower;
