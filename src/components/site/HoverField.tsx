"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

const R = 300, GRID = 28;
/**
 * A quiet background that answers the pointer on every page: a soft pool of the accent colour glides behind the cursor and
 * a fine dotted paper shows inside it. The dots belong to the page, so only the light seems to move. Mouse only; off with reduced motion.
 */
export function HoverField() {
  const box = useRef<HTMLDivElement>(null), dots = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current, d = dots.current; if (!el || !d || !matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, on = false, run = false, last = 0;
    const mod = (v: number) => ((v % GRID) + GRID) % GRID, put = () => { el.style.transform = `translate3d(${(x - R).toFixed(1)}px,${(y - R).toFixed(1)}px,0)`; d.style.transform = `translate3d(${(-mod(x - R)).toFixed(1)}px,${(-mod(y - R + scrollY)).toFixed(1)}px,0)`; };
    const tick = (t: number, ms: number) => { const k = 1 - Math.exp(-ms / 170); x += (tx - x) * k; y += (ty - y) * k; put(); if (Math.abs(tx - x) + Math.abs(ty - y) < 0.2 && Math.abs(scrollY - last) < 0.2) { gsap.ticker.remove(tick); run = false; } last = scrollY; };
    const go = () => { if (!run && on) { run = true; gsap.ticker.add(tick); } };
    const move = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; tx = e.clientX; ty = e.clientY; if (!on) { on = true; x = tx; y = ty; } const t = e.target as Element, pic = t.closest?.("img,canvas,video,input,textarea,[data-flip-media],.desk-window"); el.dataset.on = t.closest?.(".hero,.crew,.desk,.hand,.foot") ? "off" : pic ? "soft" : "full"; go(); };
    const hide = () => { on = false; el.dataset.on = "off"; };
    addEventListener("pointermove", move, { passive: true }); addEventListener("scroll", go, { passive: true }); document.documentElement.addEventListener("pointerleave", hide);
    return () => { removeEventListener("pointermove", move); removeEventListener("scroll", go); document.documentElement.removeEventListener("pointerleave", hide); gsap.ticker.remove(tick); };
  }, []);
  return <div ref={box} aria-hidden className="hover-field" data-on="off"><div className="hover-glow" /><div className="hover-mask"><div ref={dots} className="hover-dots" /></div></div>;
}
