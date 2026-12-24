import gsap from "gsap";
import { hits, type Box } from "@/lib/free-space";

/**
 * Short effects on the page itself, used by the signature moves. They draw only in empty space (never over text or
 * buttons), use temporary animations instead of changing styles, and disappear at once when the visitor does anything.
 */
const NS = "http://www.w3.org/2000/svg";
type Rect = { l: number; t: number; r: number; b: number };
const box = (r: DOMRect | Rect): Rect => ("left" in r ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : r);

export class Fx {
  private svg: SVGSVGElement | null = null; private anims: Animation[] = []; private tweens: gsap.core.Animation[] = [];
  constructor(private site: HTMLElement, private solids: () => Box[], private color: string, private dark: string) {}

  clear() { this.anims.forEach((a) => a.cancel()); this.anims = []; this.tweens.forEach((t) => t.kill()); this.tweens = []; this.svg?.remove(); this.svg = null; }
  private layer() {
    if (!this.svg) { const s = document.createElementNS(NS, "svg"); s.setAttribute("aria-hidden", "true"); s.dataset.guideFx = ""; Object.assign(s.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "44" }); document.body.appendChild(s); this.svg = s; this.add(gsap.delayedCall(7, () => { if (this.svg === s) { s.remove(); this.svg = null; } })); }
    return this.svg;
  }
  private el(tag: string, a: Record<string, string | number>, parent?: Element) { const e = document.createElementNS(NS, tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, String(v))); (parent ?? this.layer()).appendChild(e); return e as SVGElement; }
  private free(b: Rect, but?: Rect) { return !hits(b, this.solids().filter((s) => !but || s.b <= but.t || s.t >= but.b - 2 || s.r <= but.l || s.l >= but.r), 1); }
  private add(t: gsap.core.Animation) { this.tweens.push(t); return t; }
  private run(e: Element, frames: Keyframe[], o: KeyframeAnimationOptions) { this.anims.push(e.animate(frames, o)); }

  // ---------- finding something to act on ----------
  private near(list: Element[], x: number, y: number, max = Infinity) {
    let best: Element | null = null, d = Infinity;
    for (const e of list) { const r = e.getBoundingClientRect(); if (r.width < 20 || r.top < 84 || r.bottom > innerHeight - 24 || r.height > max || !(e as HTMLElement).checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) continue; const k = Math.hypot(r.left - x, r.top - y); if (k < d) { d = k; best = e; } }
    return best;
  }
  heading(x: number, y: number) { return this.near([...this.site.querySelectorAll("main h1,main h2,main h3")], x, y); }
  button(x: number, y: number) { return this.near([...this.site.querySelectorAll("main a[data-magnetic],main button[type=submit]")], x, y); }
  card(x: number, y: number) { return this.near([...this.site.querySelectorAll("main [data-guide-project] [data-flip-media],main [data-guide-service]")], x, y); }
  section() { let f: Element | null = null; this.site.querySelectorAll("main section").forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= innerHeight * 0.55 && r.bottom > innerHeight * 0.55) f = s; }); return f as Element | null; }

  /** The free strip right under the last line of a heading, or null when something is already there. */
  private under(h: Element, tall: number): Rect | null {
    const g = document.createRange(); g.selectNodeContents(h); const rs = [...g.getClientRects()].filter((r) => r.width > 4); if (!rs.length) return null;
    const bottom = Math.max(...rs.map((r) => r.bottom)), last = rs.filter((r) => r.bottom > bottom - 12), l = Math.min(...last.map((r) => r.left)), r = Math.max(...last.map((q) => q.right));
    const line = { l, r, t: bottom + 1, b: bottom + 1 + tall }; return this.free(line, box(h.getBoundingClientRect())) ? line : null;
  }

  // ---------- effects ----------
  underline(h: Element | null) {
    const u = h && this.under(h, 9); if (!u) return; const w = u.r - u.l, y = u.t + 4;
    [0, 1].forEach((i) => { const p = this.el("path", { d: `M${u.l} ${y + i * 2.5} C ${u.l + w * 0.3} ${y - 3 + i * 3}, ${u.l + w * 0.6} ${y + 4 - i * 2}, ${u.r} ${y - 1 + i * 2}`, fill: "none", stroke: this.color, "stroke-width": i ? 1.6 : 3.6, "stroke-linecap": "round", "stroke-dasharray": i ? "9 3 14 2 5 4" : "none", opacity: i ? 0.65 : 1 }), clip = p.style;
      clip.clipPath = "inset(-20px 100% -20px 0)"; this.add(gsap.to(p, { clipPath: "inset(-20px 0% -20px 0)", duration: 0.8, delay: i * 0.12, ease: "power1.inOut" })); this.add(gsap.to(p, { opacity: 0, duration: 0.6, delay: 3.6 })); });
  }
  heartbeat(h: Element | null) {
    const u = h && this.under(h, 17); if (!u) return; const w = Math.min(420, u.r - u.l), y = u.t + 8, n = Math.max(2, Math.round(w / 90)), s = w / n; let d = `M${u.l} ${y}`;
    for (let i = 0; i < n; i++) { const x = u.l + i * s; d += ` L${x + s * 0.4} ${y} L${x + s * 0.48} ${y - 7} L${x + s * 0.58} ${y + 7} L${x + s * 0.66} ${y - 4} L${x + s * 0.72} ${y} L${x + s} ${y}`; }
    const p = this.el("path", { d, fill: "none", stroke: this.color, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 });
    this.add(gsap.to(p, { strokeDashoffset: 0, duration: 1.8, ease: "none" })); this.add(gsap.to(p, { strokeDashoffset: -1, duration: 1, delay: 2.4, ease: "power1.in" }));
  }
  /** An untidy line under the heading is cut straight, from left to right. */
  trim(h: Element | null) {
    const u = h && this.under(h, 20); if (!u) return; const w = Math.min(460, u.r - u.l), n = Math.round(w / 12), y = u.t + 9, o = Array.from({ length: n + 1 }, (_, i) => Math.sin(i * 2.1) * 4 + Math.sin(i * 5.3) * 4), k = { x: 0 };
    const p = this.el("path", { fill: "none", stroke: this.color, "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }), s = this.el("g", { fill: "none", stroke: "#111111", "stroke-width": 1.8, "stroke-linecap": "round" });
    const a = this.el("path", { d: "M-9 -5 L9 4 M-13 -7 a3.4 3.4 0 1 1 .1 .1" }, s), b = this.el("path", { d: "M-9 5 L9 -4 M-13 7 a3.4 3.4 0 1 0 .1 -.1" }, s);
    const draw = () => { p.setAttribute("d", o.map((v, i) => `${i ? "L" : "M"}${u.l + (i / n) * w} ${y + (i / n < k.x ? 0 : v)}`).join(" ")); s.setAttribute("transform", `translate(${u.l + k.x * w} ${y})`); const q = Math.sin(k.x * 60) * 9; a.setAttribute("transform", `rotate(${q})`); b.setAttribute("transform", `rotate(${-q})`); };
    draw(); this.add(gsap.to(k, { x: 1, duration: 1.9, ease: "none", onUpdate: draw })); this.add(gsap.to(s, { opacity: 0, duration: 0.3, delay: 2 })); this.add(gsap.to(p, { opacity: 0, duration: 0.6, delay: 3.4 }));
  }
  /** Raises an element like a weight, twice. */
  lift(h: Element | null) { if (h) this.run(h, [{ translate: "0 0" }, { translate: "0 -12px", offset: 0.25 }, { translate: "0 -12px", offset: 0.35 }, { translate: "0 0", offset: 0.5 }, { translate: "0 -14px", offset: 0.75 }, { translate: "0 -14px", offset: 0.85 }, { translate: "0 0" }], { duration: 2000, easing: "ease-in-out" }); }
  hop(e: Element | null) { if (e) this.run(e, [{ translate: "0 0" }, { translate: "0 -7px" }, { translate: "0 0" }, { translate: "0 -3px" }, { translate: "0 0" }], { duration: 700, easing: "ease-in-out" }); }
  /** A pale layer of colour falls down behind the content of a section. The text above it stays as it was. */
  drape() {
    const s = this.section(); if (!s || getComputedStyle(s).backgroundImage !== "none") return; const tint = `color-mix(in srgb, ${this.color} 13%, transparent)`, img = `linear-gradient(${tint}, ${tint})`, base = { backgroundImage: img, backgroundRepeat: "no-repeat" };
    this.run(s, [{ ...base, backgroundSize: "100% 0%", easing: "cubic-bezier(.3,.8,.3,1)" }, { ...base, backgroundSize: "100% 100%", offset: 0.25 }, { ...base, backgroundSize: "100% 100%", offset: 0.8, easing: "ease-in" }, { ...base, backgroundSize: "100% 0%" }], { duration: 5200 });
  }
  /** A line is drawn just outside a card and the card rises a little. */
  unlock(c: Element | null) {
    if (!c) return; const r = c.getBoundingClientRect(), g = 9; if (r.left - g < 2 || r.right + g > innerWidth - 2) return;
    const e = this.el("rect", { x: r.left - g, y: r.top - g, width: r.width + g * 2, height: r.height + g * 2, rx: 20, fill: "none", stroke: this.color, "stroke-width": 3, pathLength: 1, "stroke-dasharray": 1, "stroke-dashoffset": 1 });
    this.add(gsap.to(e, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" })); this.add(gsap.to(e, { opacity: 0, duration: 0.5, delay: 2.8 })); this.run(c, [{ translate: "0 0" }, { translate: "0 -5px", offset: 0.3 }, { translate: "0 -5px", offset: 0.8 }, { translate: "0 0" }], { duration: 2600, delay: 700, easing: "ease-in-out" });
  }
  /** Things that fly are hidden while they would pass over anything readable. */
  private hide(e: SVGElement, x: number, y: number, r: number, s: Box[]) { e.style.opacity = hits({ l: x - r, r: x + r, t: y - r, b: y + r }, s) ? "0" : "1"; }
  plane(x: number, y: number) {
    const nav = document.querySelector("header nav")?.getBoundingClientRect(), tx = nav && nav.width ? nav.left - 34 : innerWidth * 0.6, ty = 34, s = this.solids().filter((b) => b.b > 73), k = { t: 0 };
    const e = this.el("g", {}); this.el("path", { d: "M-15 -8 L16 0 L-15 8 L-9 0 Z", fill: "#FFFFFF", stroke: this.dark, "stroke-width": 1.6, "stroke-linejoin": "round" }, e); this.el("path", { d: "M-9 0 L16 0", stroke: this.color, "stroke-width": 1.8 }, e);
    const cx = (x + tx) / 2, cy = Math.min(y, ty) - 40 + (y - ty) * 0.55, at = (t: number) => [(1 - t) ** 2 * x + 2 * t * (1 - t) * cx + t * t * tx, (1 - t) ** 2 * y + 2 * t * (1 - t) * cy + t * t * ty];
    this.add(gsap.to(k, { t: 1, duration: 2, ease: "sine.inOut", onUpdate: () => { const [a, b] = at(k.t), [c, d] = at(Math.min(1, k.t + 0.01)); e.setAttribute("transform", `translate(${a} ${b}) rotate(${k.t > 0.985 ? 0 : (Math.atan2(d - b, c - a) * 180) / Math.PI})`); this.hide(e, a, b, 14, s); } }));
    this.add(gsap.to(e, { opacity: 0, duration: 0.5, delay: 3.6 })); if (nav?.width) this.add(gsap.delayedCall(2, () => { const n = document.querySelector("header nav"); if (n) this.hop(n); }));
  }
  balloons(from: Element | null, x: number, y: number) {
    const r = from?.getBoundingClientRect(), s = this.solids(), kinds = [this.color, "#FFC94D", this.dark, "#8AC6E8", "#7FC09A"];
    for (let i = 0; i < 12; i++) { // half from the button, half from the guide
      const b = r && i % 2 === 0, bx = b ? r.left - 24 + ((r.width + 48) * i) / 11 : x + (i - 5.5) * 16, by = b ? r.top - 24 : y, k = { t: 0 }, g = this.el("g", {}), up = 260 + (i % 3) * 70, sway = 14 + (i % 4) * 5;
      this.el("path", { d: "M0 17 q4 9 -1 18", stroke: "#9A938A", "stroke-width": 1, fill: "none" }, g); this.el("ellipse", { rx: 12, ry: 15, fill: kinds[i % 5] }, g); this.el("ellipse", { cx: -4, cy: -5, rx: 2.6, ry: 4, fill: "#FFFFFF", opacity: 0.65 }, g); g.style.opacity = "0";
      this.add(gsap.to(k, { t: 1, duration: 2.8 + (i % 3) * 0.4, delay: i * 0.09, ease: "sine.in", onUpdate: () => { const px = bx + Math.sin(k.t * 6 + i) * sway, py = by - k.t * up; g.setAttribute("transform", `translate(${px} ${py}) scale(${Math.min(1, k.t * 8)})`); if (k.t > 0.88) g.style.opacity = String(Math.min(+g.style.opacity, (1 - k.t) / 0.12)); else this.hide(g, px, py + 6, 20, s); } }));
    }
  }
  /** A plate slides in under the button, and the button hops on it. */
  plate(b: Element | null) {
    if (!b) return; const r = b.getBoundingClientRect(), w = Math.min(r.width * 0.62, 120), cx = r.left + r.width / 2, y = r.bottom + 9; this.hop(b);
    if (!this.free({ l: cx - w, r: cx + w, t: r.bottom + 2, b: y + 12 }, box(r))) return;
    const g = this.el("g", {}, this.el("g", { transform: `translate(${cx} ${y})` })); this.el("path", { d: `M${-w} -5 Q${-w * 0.7} 6 ${-w * 0.42} 7 L${w * 0.42} 7 Q${w * 0.7} 6 ${w} -5 Z`, fill: "#FFFFFF", stroke: this.color, "stroke-width": 2, "stroke-linejoin": "round" }, g);
    this.add(gsap.fromTo(g, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.6, ease: "back.out(1.5)" })); this.add(gsap.to(g, { opacity: 0, duration: 0.5, delay: 3.2 }));
  }
}
