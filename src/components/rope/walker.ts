import gsap from "gsap";
import { CELL, COUNT, FRAMES, TALL } from "./frames";
import { dipAt, draw, hang, walk, type Line } from "./line";

export type WalkerParts = { head: HTMLElement; man: HTMLElement; reel: { current: HTMLElement | null }; done: SVGPathElement; rest: SVGPathElement };
/** Where the line is tied while the menu is shown, how high it hangs, and how large the character is. */
export type Place = { x0: number; x1: number; y: number; wide: number; size: number; top: number };
/**
 * The character on the line. It is asked where to go and does the rest: walks, runs, wobbles, waves, sits down after a while.
 * The menu shows and hides around it: `away` goes from 0 (menu) to 1 (the line as a reading line at the very top).
 */
export class Walker {
  private place: Place = { x0: 0, x1: 100, y: 50, wide: 100, size: 48, top: 40 }; private s = { away: 0, hop: 0, pluck: 0 }; private x = NaN; private v = 0; private target = 0; private read = 0; private left = false; private phase = 0; private lean = 0; private dip = 0; private fast = 0; private unsteady = 0; private wave = false; private swing = 0; private woke = 0; private sitting = false; private on = false; private shown = -1; private strip: HTMLElement | null = null; private heavy = true; private here = false; private flat = ""; private told = -1;
  constructor(private p: WalkerParts, private calm: boolean) {}
  measure(v: Place) { this.place = v; if (!this.here) return; this.kick(); }
  /** Without a picture the line hangs straight. */
  weigh(yes: boolean) { this.heavy = yes; this.p.man.style.visibility = yes ? "" : "hidden"; this.kick(); }
  /** `at` is a place on the line in pixels. The first time the character is simply there. */
  go(at: number, wave = false) { if (at !== this.target || wave !== this.wave) this.wake(); this.target = at; this.wave = wave; if (!this.here) { this.here = true; this.x = at; } this.kick(); }
  progress(k: number) { this.read = k; if (this.s.away > 0) { this.wake(); this.kick(); } }
  hide(away: boolean) { gsap.to(this.s, { away: away ? 1 : 0, duration: this.calm ? 0.01 : away ? 0.38 : 0.26, ease: "power2.out", overwrite: "auto" }); this.wake(); this.kick(); }
  /** Chosen: a little jump, and the line rings like a string. */
  pick() { this.wake(); if (this.calm) return; gsap.killTweensOf(this.s, "hop,pluck"); gsap.timeline().to(this.s, { hop: 17, duration: 0.15, ease: "power2.out" }).to(this.s, { hop: 0, duration: 0.15, ease: "power2.in" }); this.s.pluck = 9; gsap.to(this.s, { pluck: 0, duration: 0.95, ease: "power2.out" }); this.kick(); }
  wake() { this.woke = performance.now(); this.sitting = false; }
  /** Middle of the character, for whatever belongs to it. */
  get at() { return this.x; }
  stop() { this.on = false; gsap.ticker.remove(this.tick); gsap.killTweensOf(this.s); }
  kick() { if (this.on || !this.here) return; this.on = true; gsap.ticker.add(this.tick); }

  private tick = (time: number, ms: number) => {
    const { p, s, place: q, calm } = this, dt = Math.min(0.1, ms / 1000), a = s.away, line: Line = { x0: q.x0 * (1 - a), x1: q.x1 + (q.wide - q.x1) * a, y: q.y + (q.top - q.y) * a };
    const to = this.target + (18 + this.read * (q.wide - 36) - this.target) * a, was = this.x; if (calm) { this.x = to; this.v = 0; } else ({ x: this.x, v: this.v } = walk(this.x, this.v, to, dt));
    const v = this.v, speed = Math.abs(v), dv = speed - this.fast; this.fast += dv * (1 - Math.exp(-dt * 6)); if (speed > 14) this.left = v < 0;
    if (this.fast > 420 && speed < 150 && a < 0.5) this.unsteady = 0.55; this.unsteady = Math.max(0, this.unsteady - dt); // a quick stop has to be balanced out
    this.lean += ((calm ? 0 : Math.max(-13, Math.min(13, v * 0.012)) + (this.unsteady ? Math.sin(time * 21) * 9 * this.unsteady : 0)) - this.lean) * (1 - Math.exp(-dt * 14));
    this.dip += ((this.heavy ? dipAt(line, this.x, a > 0.5 ? 4 : 9) * (s.hop > 2 ? 0.25 : 1) : 0) - this.dip) * (calm ? 1 : 1 - Math.exp(-dt * 15)); const pluck = s.pluck * Math.cos(time * 46);

    // which picture
    this.phase += Math.min(Math.abs(this.x - was) / (q.size * 0.62), dt * 2.7); const rested = (performance.now() - this.woke) / 1000; if (!calm && rested >= 10 && a === 0 && !this.wave) this.sitting = true;
    let n: number = FRAMES.stand[0], back = this.left;
    if (calm) back = false; else if (speed > 14) n = this.unsteady && this.fast > 420 ? FRAMES.wobble[Math.floor(time * 7) % 2] : FRAMES.walk[Math.floor((this.phase % 1) * 8)]; else if (this.unsteady) { n = FRAMES.wobble[Math.floor(time * 6) % 2]; back = false; } else if (this.wave) { n = FRAMES.wave[Math.floor(time * 4.5) % 2]; back = false; } else if (this.sitting) { this.swing += dt * 3.2; n = FRAMES.sit[Math.round(1 - Math.cos(this.swing))]; back = false; } else back = false;
    if (this.wave && calm) n = FRAMES.wave[0];
    const reel = p.reel.current; if (reel && (n !== this.shown || reel !== this.strip)) { this.shown = n; this.strip = reel; reel.style.transform = `translate3d(${(-100 * n) / COUNT}%,0,0)`; }
    const k = 1 - 0.2 * a, y = hang(line, this.x, this.x, this.dip, pluck) - s.hop; p.man.style.transform = `translate3d(${this.x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${this.lean.toFixed(2)}deg) scale(${(back ? -k : k).toFixed(3)},${k.toFixed(3)})`;
    const d = `${draw(line, line.x0, Math.max(line.x0, this.x), this.x, this.dip, pluck)}|${draw(line, Math.max(line.x0, this.x), line.x1, this.x, this.dip, pluck)}`; if (d !== this.flat) { this.flat = d; const [e, f] = d.split("|"); p.done.setAttribute("d", e); p.rest.setAttribute("d", f); p.rest.style.opacity = (1 - 0.72 * a).toFixed(2); }
    if (a !== this.told) { this.told = a; p.head.style.setProperty("--away", a.toFixed(3)); }

    if (this.x === to && !v && !s.hop && !s.pluck && !this.wave && !this.unsteady && this.fast < 5 && Math.abs(this.lean) < 0.05 && (a === 0 || a === 1) && !gsap.isTweening(s) && !this.sitting && (rested > 0.6 || calm)) { this.on = false; gsap.ticker.remove(this.tick); if (!calm && a === 0) this.later(); }
  };
  private due = 0;
  /** At rest nothing is computed; the only thing left is to sit down in the end. */
  private later() { clearTimeout(this.due); this.due = window.setTimeout(() => this.kick(), Math.max(0, this.woke + 10020 - performance.now())); }
  end() { clearTimeout(this.due); this.stop(); }
}
/** The box of one picture, for a character of `size` pixels, with the feet at 0,0. */
export const cell = (size: number) => { const u = size / TALL; return { width: CELL.w * u, height: CELL.h * u, left: (-CELL.w * u) / 2, top: -(CELL.h - CELL.low) * u }; };
