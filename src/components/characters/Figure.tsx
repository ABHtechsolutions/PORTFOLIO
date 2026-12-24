"use client";
import { Component, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { Look } from "./rig";

/** If the 3D code fails for any reason, the still image stays on screen instead. */
export class Guard extends Component<{ children: ReactNode; onFail?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Pauses rendering when `ref` is off screen, and mounts 3D only once it has been near the viewport. */
export function useOnScreen(ref: RefObject<HTMLElement | null>, margin = "200px") {
  const [on, setOn] = useState(false), [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { setOn(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { rootMargin: margin });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, margin]);
  return { on, seen };
}

/** Pointer position relative to an element, from -1 to 1. */
export function useLook(ref: RefObject<HTMLElement | null>) {
  const look = useRef<Look>({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect(); if (!r || e.pointerType === "touch") return;
      look.current = { x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), y: Math.max(-1, Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2)) };
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [ref]);
  return look;
}
