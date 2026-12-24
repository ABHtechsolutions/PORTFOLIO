"use client";
import { useSyncExternalStore } from "react";

/** 0 = low, 1 = medium, 2 = high. A first guess from the device; the people screen draws fewer pixels when the measured frame rate is poor. */
export type Tier = 0 | 1 | 2;
export type Gfx = { gl: boolean; still: boolean; low: boolean; tier: Tier };
let cache: Gfx | null = null;

function detect(): Gfx {
  let gl = false;
  try { const c = document.createElement("canvas").getContext("webgl2"); gl = !!c; c?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* no WebGL */ }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const cores = nav.hardwareConcurrency ?? 8, mem = nav.deviceMemory ?? 8;
  if (cores <= 2 || mem <= 2 || nav.connection?.saveData) gl = false; // weak device: still images
  const touch = matchMedia("(pointer: coarse)").matches, apple = /iPhone|iPad/.test(nav.userAgent);
  const tier: Tier = (mem <= 4 && touch) || (cores <= 4 && !apple) ? 0 : touch || innerWidth < 768 || cores < 8 ? 1 : 2;
  return { tier, gl, still: matchMedia("(prefers-reduced-motion: reduce)").matches, low: matchMedia("(pointer: coarse)").matches || innerWidth < 768 || cores <= 4 };
}
const subscribe = (cb: () => void) => {
  const mq = matchMedia("(prefers-reduced-motion: reduce)"), f = () => { cache = null; cb(); };
  mq.addEventListener("change", f); return () => mq.removeEventListener("change", f);
};
/** What this device can show. `null` on the server and during hydration. */
export const useGfx = () => useSyncExternalStore(subscribe, () => (cache ??= detect()), () => null);
/** How many pixels are drawn for each pixel of the page: never more than one and a half, and exactly one on weak phones. */
export const sharp = (): [number, number] => [1, (cache ??= detect()).tier === 0 ? 1 : 1.5];
/** Set by scripts/stills.mjs, which photographs the people for devices without 3D. */
export const isShoot = () => typeof document !== "undefined" && document.documentElement.dataset.shoot !== undefined;
