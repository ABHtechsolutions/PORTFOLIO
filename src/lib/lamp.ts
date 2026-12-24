import gsap from "gsap";

export type LampParts = { button: HTMLElement; swing: HTMLElement; body: HTMLElement; cord: SVGLineElement; glass: SVGElement; glow: HTMLElement; panel: HTMLElement };
/** Pulled this far, the lamp clicks. */
export const CLICK = 40;
/** The cord gives less the further it is pulled. */
export const stretch = (d: number) => (d <= 0 ? 0 : 74 * (1 - Math.exp(-d / 74)));
/** One step of a hanging weight: a spring back to `aim` with a little friction. */
export function hang(a: number, v: number, aim: number, dt: number): [number, number] { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { v += ((aim - a) * 62 - v * 3.4) * h; a += v * h; } return [Math.max(-34, Math.min(34, a)), v]; }

/**
 * The bulb on its cord and the menu it lights. Everything it can do is a number in `s`, drawn once per frame, and the menu is one timeline that can
 * turn round at any moment: however fast somebody pulls, the last pull decides and nothing can get stuck half way.
 */
export class Lamp {
  private s = { go: 0, lift: 0, pull: 0, lit: 0, hint: 0 }; private a = 0; private v = 0; private lean = 0; private x = 0; private vx = 0; private run = false; private open = false; private t: gsap.core.Timeline; private q: (s: string) => Element[]; private far = 0; private big = 1; private beams: HTMLElement[]; private tilt: HTMLElement | null;
  constructor(private p: LampParts, private calm: boolean) {
    this.q = gsap.utils.selector(p.panel); this.beams = [...p.panel.querySelectorAll<HTMLElement>(".light-beam")]; this.tilt = p.panel.querySelector<HTMLElement>(".light-tilt"); const q = this.q, s = this.s, t = gsap.timeline({ paused: true, onUpdate: () => this.kick() }).set(p.panel, { visibility: "visible" }, 0); this.t = t;
    if (calm) t.set(s, { go: 1 }, 0.001).fromTo(p.panel, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.002);
    else t.fromTo(q(".light-dark"), { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "sine.inOut" }, 0.05).to(s, { go: 1, duration: 0.52, ease: "power2.inOut" }, 0.08)
      .fromTo(q(".light-cone"), { opacity: 0, scaleY: 0.12 }, { opacity: 1, scaleY: 1, duration: 0.36, ease: "power2.out" }, 0.42).fromTo(q(".light-word"), { opacity: 0, y: -22 }, { opacity: 1, y: 0, duration: 0.24, ease: "power2.out", stagger: 0.025 }, 0.44).fromTo(q(".light-pool"), { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.58).fromTo(q(".light-guide,.light-foot"), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.26, ease: "power2.out" }, 0.54);
    this.measure(); this.draw();
  }
  measure() { const b = this.p.button; this.far = document.documentElement.clientWidth / 2 - (b.offsetLeft + b.offsetWidth / 2); this.big = innerHeight >= 600 && innerWidth >= 700 ? 1.3 : 1; this.kick(); }
  private draw() {
    const { s, p } = this; p.button.style.transform = `translate3d(${(s.go * this.far).toFixed(2)}px,${(-s.lift * 150).toFixed(2)}px,0) scale(${(1 + (this.big - 1) * s.go).toFixed(4)})`; p.swing.style.transform = `rotate(${this.a.toFixed(3)}deg)`; p.body.style.transform = `translate3d(0,${s.pull.toFixed(2)}px,0)`; p.cord.setAttribute("y2", (16 + s.pull).toFixed(2));
    p.glass.style.fillOpacity = s.lit.toFixed(3); p.glow.style.opacity = Math.max(s.lit, s.hint * 0.4).toFixed(3); for (const b of this.beams) b.style.opacity = s.lit.toFixed(3); if (this.tilt) this.tilt.style.transform = `rotate(${this.a.toFixed(3)}deg)`;
  }
  private tick = (_: number, ms: number) => {
    const dt = Math.min(0.04, ms / 1000), x = this.s.go * this.far, vx = x - this.x; if (this.calm) { this.a = this.v = 0; } else { this.v += (vx - this.vx) * 2.4 * Math.min(1, 700 / Math.abs(this.far || 1)); [this.a, this.v] = hang(this.a, this.v, this.lean, dt); }
    this.x = x; this.vx = vx; this.draw(); if (Math.abs(this.a - this.lean) < 0.03 && Math.abs(this.v) < 0.05 && !vx && !gsap.isTweening(this.s) && !this.t.isActive()) { gsap.ticker.remove(this.tick); this.run = false; }
  };
  kick() { if (!this.run) { this.run = true; gsap.ticker.add(this.tick); } }
  private to(v: Partial<Lamp["s"]>, duration: number, ease = "power2.out") { gsap.to(this.s, { ...v, duration: this.calm ? 0.01 : duration, ease, overwrite: "auto" }); this.kick(); }
  push(v: number) { if (this.calm) return; this.v += v; this.kick(); }
  /** Up out of view, or back down with a gentle swing. */
  lift(away: boolean) { if (away) this.to({ lift: 1 }, 0.34, "power2.in"); else { this.to({ lift: 0 }, 0.6, "back.out(1.5)"); this.push(46); } }
  hint(on: boolean) { this.to({ hint: on ? 1 : 0 }, 0.25); if (on) this.push(34); }
  drag(dx: number, dy: number) { gsap.killTweensOf(this.s, "pull"); this.s.pull = this.calm ? 0 : stretch(dy); this.lean = this.calm ? 0 : Math.max(-16, Math.min(16, -dx * 0.16)); this.kick(); }
  /** Lets go of the cord: it springs back. */
  free() { this.lean = 0; this.to({ pull: 0 }, 0.75, "elastic.out(1.1,.38)"); }
  /** Leans the light, -1 to the left, 1 to the right. */
  aim(k: number) { this.lean = this.calm ? 0 : -k * 11; this.kick(); }
  set(open: boolean) { if (open === this.open) return; this.open = open; this.lean = 0; this.measure(); this.to({ lit: open ? 1 : 0 }, open ? 0.12 : 0.06, "none"); if (open) { gsap.killTweensOf(this.s, "lift"); this.s.lift = 0; this.t.timeScale(1).play(); } else this.t.timeScale(1.25).reverse(); this.kick(); }
  /** Off and back in its corner at once, unseen, behind the light that fills the screen. */
  home() { this.open = false; this.lean = 0; this.a = this.v = 0; gsap.killTweensOf(this.s); this.t.pause(0); Object.assign(this.s, { go: 0, lift: 0, pull: 0, lit: 0, hint: 0 }); this.x = this.vx = 0; gsap.set(this.p.panel, { visibility: "hidden" }); this.draw(); }
  stop() { gsap.ticker.remove(this.tick); this.run = false; gsap.killTweensOf(this.s); this.t.kill(); }
}
