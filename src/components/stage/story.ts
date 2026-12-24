import gsap from "gsap";
import { AUDIENCES } from "@/data/audiences";
import { OUTLINES } from "./outlines";
import { FOUR, GAP, lineUp } from "./roam";

type Pt = { x: number; y: number };
/** Everything the opening draws, in screen pixels: a flowing lead-in from the dot, then one line around four people. */
export function drawing(w: number, h: number) {
  const { u, feet } = lineUp(w, h), base = feet + 0.082 * u, dot = { x: w / 2, y: h * 0.44 }, left = w / 2 - 1.5 * GAP * u;
  const people = FOUR.map((_, k) => OUTLINES[k].map(([x, y]) => ({ x: w / 2 + (k - 1.5) * GAP * u + x * u, y: feet - y * u }))), first = people[0][0], tight = w < 640, top = Math.max(76, feet - u * 2.9), pad = Math.max(16, Math.min(w * 0.09, left - 0.6 * u));
  const A = { x: w * (tight ? 0.8 : 0.66), y: top + (dot.y - top) * 0.5 }, B = { x: w * 0.45, y: top }, C = { x: pad, y: top + (base - top) * 0.55 }, H = h * 0.13;
  const lead = [...bend(dot, { x: dot.x + w * 0.09, y: dot.y }, { x: A.x, y: A.y + H * 0.8 }, A), ...bend(A, { x: A.x, y: A.y - H * 0.75 }, { x: B.x + w * 0.1, y: B.y }, B), ...bend(B, { x: B.x - w * 0.2, y: B.y }, { x: C.x, y: C.y - H * 1.5 }, C), ...bend(C, { x: C.x, y: C.y + (base - C.y) * 0.85 }, { x: first.x - (first.x - C.x) * 0.62, y: base }, first), first];
  const body = people.map((p) => p.slice()), end = { x: people[3][0].x + 0.85 * u, y: people[3][0].y }; return { u, base, dot, lead, body, end };
}
/** One soft bend, as many small steps. */
function bend(a: Pt, b: Pt, c: Pt, e: Pt) { return Array.from({ length: 48 }, (_, i) => { const t = i / 48, s = 1 - t, f = (q: "x" | "y") => s * s * s * a[q] + 3 * s * s * t * b[q] + 3 * s * t * t * c[q] + t * t * t * e[q]; return { x: f("x"), y: f("y") }; }); }
const d = (p: Pt[], close = false) => { let s = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`; for (let i = 1; i < p.length; i++) s += `L${p[i].x.toFixed(1)} ${p[i].y.toFixed(1)}`; return close ? s + "Z" : s; };

/** The whole pen stroke with its running length, so the position at any moment costs next to nothing. */
class Stroke {
  len: number[] = [0]; constructor(public p: Pt[]) { for (let i = 1; i < p.length; i++) this.len.push(this.len[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y)); }
  get total() { return this.len[this.len.length - 1]; }
  at(s: number): Pt { const L = this.len; if (s <= 0) return this.p[0]; if (s >= this.total) return this.p[this.p.length - 1]; let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } const t = (s - L[a]) / (L[b] - L[a] || 1), p = this.p[a], q = this.p[b]; return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; }
}

export type StoryParts = { root: HTMLElement; dot: HTMLElement; num: HTMLElement; caps: HTMLElement[]; svg: SVGSVGElement; lead: SVGPathElement; line: SVGPathElement; ring: SVGPathElement; ground: SVGGElement; floor: SVGPathElement; fills: SVGPathElement[]; clips: SVGRectElement[] };
export const partsOf = (root: HTMLElement): StoryParts => { const q = <T extends Element>(s: string) => [...root.querySelectorAll<T>(s)]; return { root, dot: q<HTMLElement>("[data-dot]")[0], num: q<HTMLElement>("[data-num]")[0], caps: q<HTMLElement>("[data-cap]"), svg: q<SVGSVGElement>("svg")[0], lead: q<SVGPathElement>("[data-lead]")[0], line: q<SVGPathElement>("[data-line]")[0], ring: q<SVGPathElement>("[data-ring]")[0], ground: q<SVGGElement>("[data-ground]")[0], floor: q<SVGPathElement>("[data-floor]")[0], fills: q<SVGPathElement>("[data-fill]"), clips: q<SVGRectElement>("[data-clip]") }; };
const accents = FOUR.map((i) => AUDIENCES[i].accent), RING = 13;

/** "It starts with a dot": the drawn length of one line is the real loading progress. */
export class Story {
  private stroke!: Stroke; private people!: Stroke; private marks: number[] = []; private leadLen = 0; private p = 0; private v = 0; private real = 0; private on = false; private orbit = 0; private spin = 0; private idle = 0; private cap = 0; private filled = 0; private nx = 0; private ny = 0; private finished = false; private box!: ReturnType<typeof drawing>; private tw: gsap.core.Animation[] = []; private side = 1; private loops = false; private wait = () => {};
  constructor(private el: StoryParts, private again: boolean, private onDrawn: () => void) { this.layout(); this.start(); }
  /** Measures everything for this screen. The progress stays, so turning a phone does not start again. */
  layout() {
    const w = innerWidth, h = innerHeight, b = (this.box = drawing(w, h)), e = this.el, all = [...b.lead], line: Pt[] = []; this.marks = [];
    e.svg.setAttribute("viewBox", `0 0 ${w} ${h}`); b.body.forEach((p, k) => { line.push(...p); e.fills[k].setAttribute("d", d(p, true)); e.fills[k].setAttribute("fill", accents[k]); const xs = p.map((q) => q.x), ys = p.map((q) => q.y), c = e.clips[k]; c.setAttribute("x", `${Math.min(...xs) - 2}`); c.setAttribute("width", `${Math.max(...xs) - Math.min(...xs) + 4}`); c.setAttribute("y", `${Math.min(...ys) - 2}`); c.setAttribute("height", `${b.base - Math.min(...ys) + 4}`); });
    line.push(b.end); all.push(...line.slice(1)); this.stroke = new Stroke(all); this.people = new Stroke(line); this.leadLen = this.stroke.total - this.people.total; let n = b.lead.length - 1; for (const p of b.body) { n += p.length; this.marks.push(this.stroke.len[n - 1]); }
    e.lead.setAttribute("d", d(b.lead)); e.line.setAttribute("d", d(line)); e.floor.setAttribute("d", d([line[0], b.end])); gsap.set(e.dot, { left: b.dot.x, top: b.dot.y }); this.draw(0);
  }
  /** The browser itself lets the dot fall and, while the 3D engine starts, turn small loops. Neither can stutter, whatever the page is busy with. The pen takes over at a moment when the dot rests in the middle. */
  private start() {
    const e = this.el, [fall, loop] = e.dot.getAnimations?.() ?? []; this.nx = this.box.dot.x; this.ny = this.box.dot.y;
    this.wait = () => {
      const c = loop?.effect?.getComputedTiming(), late = Number(loop?.currentTime ?? 0) - Number(c?.delay ?? 0), turn = (late % Number(c?.duration || 1)) / Number(c?.duration || 1); if (this.real < 0.3 || (fall && fall.playState === "running" && Number(fall.currentTime ?? 0) < Number(fall.effect?.getComputedTiming().endTime ?? 0)) || (late > 0 && turn > 0.05 && turn < 0.975)) return;
      gsap.ticker.remove(this.wait); e.dot.style.animation = "none"; this.on = true; gsap.ticker.add(this.tick); this.tw.push(gsap.to(e.num, { opacity: 1, duration: 0.3 }));
    }; gsap.ticker.add(this.wait);
  }
  load(v: number) { this.real = Math.max(this.real, v); }
  get progress() { return this.p; }
  private tick = (_t: number, ms: number) => {
    const dt = Math.min(ms / 1000, 1 / 24), top = this.again ? 2.1 : 0.86, left = this.real - this.p, want = Math.min(top, left * (this.again ? 9 : 6)); // follows the real value like something heavy on a spring: it never jumps
    this.v += (want - this.v) * (1 - Math.exp(-dt * (this.again ? 14 : 7))); const near = left < 0.03 && this.real < 1; this.idle = near ? this.idle + dt : 0;
    if (!this.loops && this.idle > 0.12) { this.loops = true; this.spin = 0; this.side *= -1; }
    if (this.loops) { const turn = Math.floor(this.spin + 0.0001), sp = 0.95; const next = this.spin + dt * sp * (0.55 + 0.45 * Math.sin(Math.min(1, this.spin * 4) * Math.PI / 2)); if (Math.floor(next) > turn && this.real - this.p > 0.03) { this.loops = false; this.spin = 0; this.v = 0.05; } else this.spin = next; } else this.p = Math.min(1, this.p + this.v * dt);
    if (this.real >= 1 && this.p > 0.9985) this.p = 1; this.draw(dt); if (this.p >= 1 && !this.finished) this.finish();
  };
  /** Puts pen, line, number and caption where the progress says. */
  private draw(dt: number) {
    const e = this.el, s = this.p * this.stroke.total, here = this.stroke.at(s), a = this.stroke.at(s - 5), b = this.stroke.at(s + 5), dir = Math.atan2(b.y - a.y, b.x - a.x); let x = here.x, y = here.y;
    const on = Math.min(1, this.spin * 6), nx = -Math.sin(dir) * this.side, ny = Math.cos(dir) * this.side; if (this.loops) { const th = this.spin * Math.PI * 2, r = RING; x += nx * r * (1 - Math.cos(th)) + Math.cos(dir) * r * Math.sin(th); y += ny * r * (1 - Math.cos(th)) + Math.sin(dir) * r * Math.sin(th); }
    // a small loop is a circle that starts and ends on the line; its tail follows the dot
    if (this.loops) { const n = 24, from = Math.max(0, this.spin - 0.72), pts: Pt[] = []; for (let i = 0; i <= n; i++) { const q = (from + ((this.spin - from) * i) / n) * Math.PI * 2; pts.push({ x: here.x + nx * RING * (1 - Math.cos(q)) + Math.cos(dir) * RING * Math.sin(q), y: here.y + ny * RING * (1 - Math.cos(q)) + Math.sin(dir) * RING * Math.sin(q) }); } e.ring.setAttribute("d", d(pts)); e.ring.style.opacity = "1"; } else if (e.ring.style.opacity !== "0") e.ring.style.opacity = "0";
    const drawn = Math.min(s, this.leadLen), tail = Math.max(0, Math.min(this.leadLen, (s - this.leadLen) * 1.15)); e.lead.style.strokeDasharray = `${Math.max(0, drawn - tail).toFixed(1)} 99999`; e.lead.style.strokeDashoffset = `${(-tail).toFixed(1)}`; e.lead.style.visibility = drawn - tail < 1 ? "hidden" : "visible"; // the lead-in is picked up again while the people are drawn
    const L = Math.max(0, s - this.leadLen); e.line.style.strokeDasharray = `${L.toFixed(1)} 99999`; e.line.style.visibility = L < 0.5 ? "hidden" : "visible";
    const fast = Math.min(1, (this.v * this.stroke.total) / 5200) * (this.loops ? 0 : 1), sx = 1 + fast * 0.55 + (this.loops ? on * 0.06 : 0), look = this.loops ? dir + this.side * this.spin * Math.PI * 2 : dir; e.dot.style.transform = `translate(${(x - this.box.dot.x).toFixed(2)}px,${(y - this.box.dot.y).toFixed(2)}px) rotate(${look.toFixed(3)}rad) scale(${sx.toFixed(3)},${(1 / Math.sqrt(sx)).toFixed(3)})`;
    const k = dt ? 1 - Math.exp(-dt * 11) : 1; this.nx += (x - this.nx) * k; this.ny += (y - this.ny) * k; const wide = innerWidth; e.num.style.transform = `translate(${Math.min(wide - 44, Math.max(12, this.nx + 17)).toFixed(1)}px,${(this.ny - 33).toFixed(1)}px)`; const text = `${Math.round(this.p * 100)}`; if (e.num.textContent !== text) e.num.textContent = text;
    const c = this.p < 0.05 ? 0 : s < this.leadLen + 20 ? 1 : 2; if (c !== this.cap) { const from = this.cap; this.cap = c; this.tw.push(gsap.to(e.caps[from], { opacity: 0, y: -8, duration: 0.3, ease: "sine.inOut", overwrite: true }), gsap.fromTo(e.caps[c], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, delay: 0.1, ease: "sine.out", overwrite: true })); }
    while (this.filled < 4 && s >= this.marks[this.filled] - 2 && this.on) this.fill(this.filled++);
  }
  private fill(k: number) { const c = this.el.clips[k]; this.el.fills[k].style.visibility = "visible"; this.tw.push(gsap.fromTo(c, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: this.again ? 0.26 : 0.55, ease: "sine.inOut" })); }
  private finish() { this.finished = true; this.on = false; gsap.ticker.remove(this.tick); const e = this.el; this.tw.push(gsap.to(e.dot, { scale: 0, duration: 0.3, ease: "sine.in" }), gsap.to(e.num, { opacity: 0, duration: 0.3, delay: 0.1 })); gsap.delayedCall(this.again ? 0.12 : 0.34, this.onDrawn); }
  /** The real people have appeared: the colour goes, the line sinks to the ground, becomes the ground and fades. */
  settle(quick: boolean) {
    const e = this.el, w = innerWidth, t = quick ? 0.7 : 1; e.line.style.strokeDasharray = "none"; const y = this.box.base;
    return gsap.timeline().to(e.fills, { opacity: 0, duration: 0.3 * t, ease: "sine.inOut" }, 0).to(e.caps, { opacity: 0, duration: 0.4, ease: "sine.inOut" }, 0.25 * t).to(e.ground, { scaleY: 0.25, svgOrigin: `${w / 2} ${y}`, duration: 0.5 * t, ease: "power2.in" }, 0.12 * t).to(e.line, { opacity: 0, duration: 0.3 * t, ease: "sine.inOut" }, 0.28 * t).to(e.floor, { opacity: 1, duration: 0.25 * t, ease: "sine.inOut" }, 0.24 * t).to(e.floor, { scaleX: 2.6, svgOrigin: `${w / 2} ${y}`, duration: 0.85 * t, ease: "sine.inOut" }, 0.4 * t).to(e.floor, { opacity: 0, duration: 0.5 * t, ease: "sine.inOut" }, 0.8 * t);
  }
  stop() { this.finished = true; gsap.ticker.remove(this.wait); gsap.ticker.remove(this.tick); for (const t of this.tw) t.kill(); }
}
/** For people who prefer no motion: the finished drawing, standing still. */
export function stillDrawing(e: StoryParts) { const b = drawing(innerWidth, innerHeight); e.svg.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`); e.line.setAttribute("d", d([...b.body.flat(), b.end])); e.caps.forEach((c, i) => { c.style.opacity = i === 2 ? "1" : "0"; }); }
