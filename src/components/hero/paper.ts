import { around, boxOf, even, longest, ramp, runDown, shift, wayOf, type Box, type Dot, type Way } from "./ink";
import { partsOf, SHEET } from "./Site";
import type { Kind } from "./ink";

/** One finished scribble with the website it becomes. `f` runs from the scribble (0) to the website (1). */
type Drawing = { kind: Kind; strokes: Dot[][]; main: Way; rest: Way[]; f: number; /** 1: gone */ gone: number };
const FRAME = 4;
/** The sheet over the hero on which all ink is drawn. Nothing here goes through React. */
export class Paper {
  strokes: Dot[][] = []; now: Drawing | null = null; old: Drawing | null = null; /** how far the line has run down the page */ run = 0; veil = 1; ink = "#2F55E8"; win: Box = { x: 0, y: 0, w: 10, h: 10 }; road: Dot[] = []; /** where a line begins when nobody has drawn */ tip = { x: 0, y: 0 }; dirty = true;
  private c: CanvasRenderingContext2D | null; private buf: Dot[][] = []; private pre: Dot[] = []; private w = 0; private h = 0; private used: Box | null = null; private k = 1;
  constructor(private el: HTMLCanvasElement) { this.c = el.getContext("2d"); }
  /** `w` and `h` are the size of the hero; the sheet hangs over its lower edge. */
  size(w: number, h: number) { const k = Math.min(devicePixelRatio || 1, 2, Math.sqrt(7e6 / (w * h))); if (w === this.w && h === this.h && k === this.k) return; this.w = w; this.h = h; this.k = k; this.el.width = Math.round(w * k); this.el.height = Math.round(h * k); this.used = null; this.dirty = true; }
  /** The place of the website has moved: drawings move along with it. */
  place(win: Box, road: Dot[]) {
    const a = this.win, k = win.w / a.w; this.win = win; this.road = even(road); this.old = null; this.dirty = true; const n = this.now; if (n) Object.assign(n, this.make(n.strokes.map((s) => s.map((d) => ({ x: (d.x - a.x) * k + win.x, y: (d.y - a.y) * k + win.y, w: d.w }))), n.kind), { f: n.f, gone: n.gone }); // the same object, because it may be on its way
  }
  make(strokes: Dot[][], kind: Kind): Drawing {
    const { win } = this, u = win.w / SHEET.w, main = longest(strokes), parts = partsOf(kind), goal = around(win, SHEET.r * u, undefined, FRAME);
    return { kind, strokes, main: wayOf(main, goal), rest: strokes.filter((s) => s !== main).slice(0, 12).map((s, i) => { const p = parts[i % parts.length]; return wayOf(s, around({ x: win.x + p.x * u, y: win.y + p.y * u, w: p.w * u, h: p.h * u }, 12 * u, 90, FRAME), 90); }), f: 0, gone: 0 };
  }
  /** Any new line makes room for itself: the finished website becomes the old one, and folds up by itself. */
  turn(kind: Kind) { this.now = this.make(this.strokes, kind); this.strokes = []; this.dirty = true; return this.now; }
  private line(p: readonly Dot[], thin = 1) {
    const c = this.c!; if (!p.length || thin <= 0.01) return; if (p.length === 1) { c.beginPath(); c.arc(p[0].x, p[0].y, (p[0].w * thin) / 2, 0, 7); c.fill(); return; }
    // pieces of equal thickness go down in one stroke
    let w = p[0].w; c.lineWidth = Math.max(0.1, w * thin); c.beginPath(); c.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; c.quadraticCurveTo(a.x, a.y, mx, my); if (Math.abs(b.w - w) > 0.25) { c.stroke(); w = b.w; c.lineWidth = Math.max(0.1, w * thin); c.beginPath(); c.moveTo(mx, my); } }
    const z = p[p.length - 1]; c.lineTo(z.x, z.y); c.stroke();
  }
  private drawing(d: Drawing, t: number, run: number, seen: Dot[][]) {
    const c = this.c!, thin = 1 - d.gone, pts = shift(d.main, d.f, t, (this.buf[0] ??= [])); const paper = ramp(d.f, 0.38, 0.5) * (1 - ramp(run, 0, 0.12)) * thin;
    if (paper > 0.01) { c.globalAlpha = paper * this.veil; c.fillStyle = "#FFFFFF"; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); c.fill(); c.fillStyle = this.ink; } c.globalAlpha = this.veil;
    const melt = (1 - ramp(d.f, 0.6, 0.76)) * (1 - ramp(run, 0, 0.4)) * thin; d.rest.forEach((w, i) => { const q = shift(w, Math.min(1, d.f * 1.08), t + i, (this.buf[i + 1] ??= [])); if (melt > 0.01) { this.line(q, melt); seen.push(q); } });
    if (run > 0) runDown(pts, this.road, run); this.line(pts, thin); if (thin > 0.01) seen.push(pts); c.globalAlpha = 1;
  }
  paint(t: number) {
    const c = this.c; if (!c || !this.dirty) return; this.dirty = false; c.setTransform(this.k, 0, 0, this.k, 0, 0); if (this.used) { const u = this.used; c.clearRect(u.x - 16, u.y - 16, u.w + 32, u.h + 32); } else c.clearRect(0, 0, this.w, this.h);
    c.lineCap = c.lineJoin = "round"; c.strokeStyle = c.fillStyle = this.ink; const seen: Dot[][] = [];
    if (this.old) this.drawing(this.old, t, 0, seen); if (this.now) this.drawing(this.now, t, this.run, seen); else if (this.strokes.length) { for (const s of this.strokes) { this.line(s); seen.push(s); } }
    else if (this.run > 0 && this.road.length) { const n = this.road.length; for (let i = 0; i < n; i++) { const o = (this.pre[i] ??= { x: 0, y: 0, w: FRAME }); o.x = this.tip.x; o.y = this.tip.y; o.w = 6; } runDown(this.pre, this.road, this.run); this.line(this.pre); seen.push(this.pre); }
    this.used = seen.length ? boxOf(seen.flat()) : { x: 0, y: 0, w: 0, h: 0 };
  }
}
