/** Where a loose sticker may lie. All measures in pixels from the top left of the stage; a sticker is known by its middle and half its size. */
export type Box = { l: number; t: number; r: number; b: number };
export type Spot = { x: number; y: number };
export type Half = { w: number; h: number };

/** Half the room a turned sticker needs. */
export const halfOf = (w: number, h: number, deg: number, extra = 0): Half => { const a = (Math.abs(deg) * Math.PI) / 180; return { w: (w * Math.cos(a) + h * Math.sin(a)) / 2 + extra, h: (w * Math.sin(a) + h * Math.cos(a)) / 2 + extra }; };
export const inside = (p: Spot, s: Half, area: Box): Spot => ({ x: Math.max(area.l + s.w, Math.min(area.r - s.w, p.x)), y: Math.max(area.t + s.h, Math.min(area.b - s.h, p.y)) });
const hits = (p: Spot, s: Half, b: Box) => p.x + s.w > b.l && p.x - s.w < b.r && p.y + s.h > b.t && p.y - s.h < b.b;
export const isClear = (p: Spot, s: Half, keep: Box[]) => !keep.some((b) => hits(p, s, b));

/** The nearest place that covers nothing in `keep`, or null when there is none. */
export function nearest(from: Spot, s: Half, area: Box, keep: Box[], step = 10): Spot | null {
  const at = inside(from, s, area); if (isClear(at, s, keep)) return at;
  let best: Spot | null = null, far = Infinity;
  const look = (x: number, y: number) => { const p = inside({ x, y }, s, area), d = Math.hypot(p.x - at.x, p.y - at.y); if (d < far && isClear(p, s, keep)) { best = p; far = d; } };
  // the way out is nearly always along an edge of what is in the way; the grid covers corners between several
  for (const b of keep) for (const [x, y] of [[b.l - s.w - 1, at.y], [b.r + s.w + 1, at.y], [at.x, b.t - s.h - 1], [at.x, b.b + s.h + 1]]) look(x, y);
  for (let y = area.t + s.h; y <= area.b - s.h; y += step) for (let x = area.l + s.w; x <= area.r - s.w; x += step) look(x, y);
  return best;
}
/** How much of a sticker would lie on others. */
const crowd = (p: Spot, s: Half, others: Box[]) => others.reduce((n, b) => n + Math.max(0, Math.min(p.x + s.w, b.r) - Math.max(p.x - s.w, b.l)) * Math.max(0, Math.min(p.y + s.h, b.b) - Math.max(p.y - s.h, b.t)), 0);
/** A random clear place, on other stickers as little as possible. With `near`, not further from it than `reach`. */
export function anywhere(s: Half, area: Box, keep: Box[], others: Box[], rand: () => number, near?: Spot, reach = 0): Spot | null {
  let best: Spot | null = null, least = Infinity;
  for (let i = 0; i < 60 && least > 0; i++) {
    const p = inside(near ? { x: near.x + (rand() * 2 - 1) * reach, y: near.y + (rand() * 2 - 1) * reach } : { x: area.l + rand() * (area.r - area.l), y: area.t + rand() * (area.b - area.t) }, s, area);
    if (!isClear(p, s, keep)) continue; const c = crowd(p, s, others); if (c < least) { best = p; least = c; }
  }
  return best ?? nearest(near ?? { x: (area.l + area.r) / 2, y: (area.t + area.b) / 2 }, s, area, keep);
}
/** A straight way that turns back at both ends, like a ball between two walls. */
export function bounce(v: number, min: number, max: number): number { const d = max - min; if (d <= 0) return min; const m = (((v - min) % (2 * d)) + 2 * d) % (2 * d); return min + (m > d ? 2 * d - m : m); }
/** The place on the straight way, closest to `v`, that `bounce` brings to `to`. */
export function unbounce(to: number, v: number, min: number, max: number): number { const d = 2 * (max - min); if (d <= 0) return to; let best = to; for (const base of [to, 2 * min - to]) { const c = base + Math.round((v - base) / d) * d; if (Math.abs(c - v) < Math.abs(best - v)) best = c; } return best; }
