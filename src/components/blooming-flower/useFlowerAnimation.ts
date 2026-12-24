"use client";
/* eslint-disable react-hooks/immutability -- the animation state is a mutable object read by the render loop on purpose */

import { useEffect, useMemo, useRef, type RefObject } from "react";
import gsap from "gsap";

/** Mutable animation state shared with the render loop. Never triggers React renders. */
export interface FlowerAnimation {
  bloom: number;
  time: number;
  wind: number;
  hover: number;
  /** smoothed pointer, -1..1 */
  px: number;
  py: number;
  reduced: boolean;
  /** current yaw of the flower rig, set by the scene */
  yaw: number;
  advance(dt: number): void;
  toggle(): void;
  pointerMove(x: number, y: number): void;
  pointerLeave(): void;
}

interface Options {
  bloomDuration: number;
  bloomProgress?: number;
  autoBloom: boolean;
  loop: boolean;
  interactive: boolean;
  scrollControlled: boolean;
  windIntensity: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function useFlowerAnimation(opts: Options, containerRef: RefObject<HTMLElement | null>): FlowerAnimation {
  const optsRef = useRef(opts);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const ctl = useRef({ follow: false, target: 0, tx: 0, ty: 0, active: false });

  // Stable object: the render loop reads it every frame.
  const anim = useMemo<FlowerAnimation>(() => {
    const self: FlowerAnimation = {
      bloom: 0,
      time: 0,
      wind: 0,
      hover: 0,
      px: 0,
      py: 0,
      reduced: false,
      yaw: 0,
      advance(dt) {
        const o = optsRef.current;
        const c = ctl.current;
        self.time += dt;
        if (c.follow) self.bloom += (c.target - self.bloom) * (1 - Math.exp(-dt * 3.5));
        const kp = 1 - Math.exp(-dt * 5);
        const tx = o.interactive && !self.reduced ? c.tx : 0;
        const ty = o.interactive && !self.reduced ? c.ty : 0;
        self.px += (tx - self.px) * kp;
        self.py += (ty - self.py) * kp;
        const near = c.active && Math.hypot(c.tx, c.ty) < 0.75 && o.interactive && !self.reduced ? 1 : 0;
        self.hover += (near - self.hover) * (1 - Math.exp(-dt * 4));
        self.wind = self.reduced ? 0 : o.windIntensity;
      },
      toggle() {
        const o = optsRef.current;
        if (!o.interactive || ctl.current.follow) return;
        tl.current?.kill();
        const opening = self.bloom < 0.5;
        const dur = Math.max(0.6, o.bloomDuration * (opening ? 1 : 0.6) * Math.abs((opening ? 1 : 0) - self.bloom));
        if (self.reduced) {
          self.bloom = opening ? 1 : 0;
          return;
        }
        tl.current = gsap.timeline().to(self, { bloom: opening ? 1 : 0, duration: dur, ease: "power1.inOut" });
      },
      pointerMove(x, y) {
        ctl.current.tx = x;
        ctl.current.ty = y;
        ctl.current.active = true;
      },
      pointerLeave() {
        ctl.current.active = false;
        ctl.current.tx = 0;
        ctl.current.ty = 0;
      },
    };
    return self;
  }, []);

  useEffect(() => {
    optsRef.current = opts;
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => {
      anim.reduced = mq.matches;
    };
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, [anim]);

  const { bloomDuration, bloomProgress, autoBloom, loop, scrollControlled } = opts;
  useEffect(() => {
    const c = ctl.current;
    tl.current?.kill();
    tl.current = null;
    c.follow = false;

    if (bloomProgress !== undefined) {
      c.follow = true;
      c.target = clamp01(bloomProgress);
      if (anim.reduced) anim.bloom = c.target;
      return;
    }
    if (scrollControlled) {
      c.follow = true;
      const onScroll = () => {
        const el = containerRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        c.target = clamp01((vh - r.top) / (vh * 0.55 + r.height / 2));
        if (anim.reduced) anim.bloom = c.target;
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      return () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      };
    }
    if (anim.reduced) {
      anim.bloom = autoBloom ? 1 : 0;
      return;
    }
    if (autoBloom) {
      const t = gsap.timeline({ delay: 0.9, repeat: loop ? -1 : 0, repeatDelay: 1.2 });
      t.to(anim, { bloom: 1, duration: bloomDuration, ease: "power1.inOut" });
      if (loop) t.to(anim, { bloom: 0, duration: bloomDuration * 0.6, ease: "power1.inOut", delay: 4 });
      tl.current = t;
    }
    return () => {
      tl.current?.kill();
    };
  }, [anim, bloomDuration, bloomProgress, autoBloom, loop, scrollControlled, containerRef]);

  return anim;
}
