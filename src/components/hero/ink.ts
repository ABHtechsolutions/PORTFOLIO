/** The drawing on the first page: how a scribble is read, and how the same line becomes the frame of a website. Everything here is plain numbers, so it can be tested. */
export type Dot = { x: number; y: number; /** thickness of the ink */ w: number };
export type Box = { x: number; y: number; w: number; h: number };
export type Kind = "store" | "business" | "app" | "page";
export const N = 240;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, gap = (a: Dot, b: Dot) => Math.hypot(a.x - b.x, a.y - b.y);
/** 0 before `a`, 1 after `b`, soft in between. */
export const ramp = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lengthOf = (p: readonly Dot[]) => { let l = 0; for (let i = 1; i < p.length; i++) l += gap(p[i - 1], p[i]); return l; };
export function boxOf(p: readonly Dot[]): Box { let x = Infinity, y = Infinity, X = -Infinity, Y = -Infinity; for (const d of p) { x = Math.min(x, d.x); y = Math.min(y, d.y); X = Math.max(X, d.x); Y = Math.max(Y, d.y); } return { x, y, w: X - x, h: Y - y }; }

/** The same line in `n` equal steps. A dot becomes a tiny ring, so even a single tap has a line to work with. */
export function even(p: readonly Dot[], n = N): Dot[] {
  const len = lengthOf(p); if (len < 9) { const b = boxOf(p), x = b.x + b.w / 2, y = b.y + b.h / 2, r = Math.max(2.5, len / 2); return Array.from({ length: n }, (_, i) => { const a = (i / (n - 1)) * Math.PI * 2; return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, w: p[0].w }; }); }
  const out: Dot[] = []; let i = 1, done = 0, step = gap(p[0], p[1]);
  for (let k = 0; k < n; k++) { const at = (k / (n - 1)) * len; while (i < p.length - 1 && done + step < at) { done += step; i++; step = gap(p[i - 1], p[i]); } const t = step ? clamp((at - done) / step) : 0, a = p[i - 1], b = p[i]; out.push({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t) }); }
  return out;
}
/** The line without its shiver: every point becomes the average of its neighbours. */
export function calmer(p: readonly Dot[], reach: number, closed = false): Dot[] {
  const n = p.length, at = (i: number) => p[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  return p.map((d, i) => { let x = 0, y = 0, s = 0; const r = closed ? reach : Math.min(reach, i, n - 1 - i); for (let k = -r; k <= r; k++) { const w = 1 - Math.abs(k) / (r + 1), q = at(i + k); x += q.x * w; y += q.y * w; s += w; } return { x: x / s, y: y / s, w: d.w }; });
}
/** Only the corners that matter (Ramer, Douglas and Peucker). */
function corners(p: readonly Dot[], far: number): Dot[] {
  if (p.length < 3) return [...p]; const a = p[0], b = p[p.length - 1], l = gap(a, b); let at = 0, most = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 1 ? gap(p[i], a) : Math.abs((b.x - a.x) * (a.y - p[i].y) - (a.x - p[i].x) * (b.y - a.y)) / l; if (d > most) { most = d; at = i; } }
  return most <= far ? [a, b] : [...corners(p.slice(0, at + 1), far).slice(0, -1), ...corners(p.slice(at), far)];
}
/** What was drawn: a small mark, a zigzag, a closed shape or a long line. Every scribble is one of them. `small`: anything below this size is a mark. */
export function read(strokes: readonly (readonly Dot[])[], small = 46): Kind {
  const all = strokes.filter((s) => s.length), total = all.reduce((l, s) => l + lengthOf(s), 0), b = boxOf(all.flat()), size = Math.hypot(b.w, b.h); if (size < small || total < small * 1.3) return "page";
  const main = longest(all), line = even(main, 160), len = lengthOf(main), own = boxOf(main), span = Math.hypot(own.w, own.h), c = corners(line, Math.max(5, span * 0.055));
  // sharp turns that keep changing side
  let sharp = 0, swaps = 0, last = 0; for (let i = 1; i < c.length - 1; i++) { const ax = c[i].x - c[i - 1].x, ay = c[i].y - c[i - 1].y, bx = c[i + 1].x - c[i].x, by = c[i + 1].y - c[i].y, turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by); if (Math.abs(turn) < 1.05) continue; sharp++; const s = Math.sign(turn); if (last && s !== last) swaps++; last = s; }
  let area = 0; for (let i = 0; i < line.length; i++) { const p = line[i], q = line[(i + 1) % line.length]; area += p.x * q.y - q.x * p.y; } area = Math.abs(area) / 2;
  const back = gap(main[0], main[main.length - 1]), full = area / Math.max(1, own.w * own.h), shut = back < Math.max(34, len * 0.2) && full > 0.3;
  if (shut && !(swaps >= 4 && full < 0.45)) return "store"; if (sharp >= 3 && swaps >= 2) return "app";
  // round and round, or a shape made of several strokes, still encloses something
  if (len > span * 3.4 && full > 0.4) return "store"; if (all.length > 2 && Math.min(b.w, b.h) > size * 0.35) return "store"; return "business";
}
export const longest = (all: readonly (readonly Dot[])[]) => all.reduce((a, b) => (lengthOf(b) > lengthOf(a) ? b : a));

/** Once around a box with round corners, in `n` equal steps; the last point is the first again. */
export function around(b: Box, r: number, n = N, w = 4): Dot[] {
  const q = Math.min(r, b.w / 2, b.h / 2), X = b.x + b.w, Y = b.y + b.h, dots: Dot[] = [], arc = (cx: number, cy: number, from: number) => { for (let i = 0; i <= 8; i++) { const a = from + (i / 8) * (Math.PI / 2); dots.push({ x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q, w }); } };
  arc(X - q, b.y + q, -Math.PI / 2); arc(X - q, Y - q, 0); arc(b.x + q, Y - q, Math.PI / 2); arc(b.x + q, b.y + q, Math.PI); dots.push({ ...dots[0] }); return even(dots, n);
}
/** Turns the closed target so that every point of the line has the shortest way to go, in the direction it was drawn. */
export function nearest(line: readonly Dot[], ring: readonly Dot[]): Dot[] {
  const n = line.length, a = boxOf(line), b = boxOf(ring), k = Math.max(b.w, b.h) / Math.max(12, a.w, a.h), ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2, open = ring.slice(0, n - 1); let best = Infinity, from = 0, way = 1;
  for (const d of [1, -1]) for (let o = 0; o < n - 1; o += 4) { let c = 0; for (let i = 0; i < n && c < best; i += 4) { const q = open[(((o + d * i) % (n - 1)) + n - 1) % (n - 1)]; c += ((line[i].x - ax) * k - q.x + bx) ** 2 + ((line[i].y - ay) * k - q.y + by) ** 2; } if (c < best) { best = c; from = o; way = d; } }
  return line.map((_, i) => ({ ...open[(((from + way * i) % (n - 1)) + n - 1) % (n - 1)] }));
}

/** Soft at both ends, and a little too far before it settles. */
const settle = (t: number) => { const u = clamp(t), e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; return e + 0.035 * Math.sin(clamp((u - 0.62) / 0.38) * Math.PI) * u; };
/** One stroke on its way: as it was drawn, without its shiver, and where every point ends up. */
export type Way = { raw: Dot[]; calm: Dot[]; goal: Dot[]; shake: number; /** how much later the two ends arrive than the middle; nothing for a closed shape */ lag: number };
export function wayOf(stroke: readonly Dot[], goal: Dot[], n = N): Way { const raw = even(stroke, n), size = boxOf(raw), shut = gap(raw[0], raw[n - 1]) < 8; const calm = calmer(calmer(raw, Math.round(n / 14), shut), Math.round(n / 14), shut), b = boxOf(calm), kx = Math.min(2.2, size.w / Math.max(1, b.w)), ky = Math.min(2.2, size.h / Math.max(1, b.h)); // untangled, but as large as it was
  for (const d of calm) { d.x = size.x + size.w / 2 + (d.x - b.x - b.w / 2) * kx; d.y = size.y + size.h / 2 + (d.y - b.y - b.h / 2) * ky; }
  return { raw, calm, goal: nearest(raw, goal), lag: gap(raw[0], raw[n - 1]) < Math.max(14, Math.hypot(size.w, size.h) * 0.3) ? 0 : 0.05, shake: clamp(Math.hypot(size.w, size.h) / 70, 1.2, 5) }; }
/** The whole change is this one number, `u` from 0 to 1: the line shivers, straightens and runs into its place; its middle goes first and its two ends meet last. */
export function shift(way: Way, u: number, t: number, out: Dot[]): Dot[] {
  const { raw, calm, goal, shake, lag } = way, n = raw.length, amp = shake * ramp(u, 0, 0.07) * (1 - ramp(u, 0.12, 0.3)), ease = ramp(u, 0.1, 0.34);
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1), edge = Math.abs(s * 2 - 1), k = settle((u - 0.15 - edge * lag) / 0.4), a = raw[i], b = calm[i], g = goal[i], x = mix(a.x, b.x, ease), y = mix(a.y, b.y, ease), j = amp * (1 - k); // two waves that never repeat together look like a tremble, not like noise
    const o = (out[i] ??= { x: 0, y: 0, w: 0 }); o.x = mix(x, g.x, k) + j * (Math.sin(t * 61 + s * 47) + 0.6 * Math.sin(t * 43 - s * 91)); o.y = mix(y, g.y, k) + j * (Math.cos(t * 53 + s * 59) + 0.6 * Math.sin(t * 71 + s * 83)); o.w = mix(a.w, g.w, ramp(k, 0, 1)) * (1 + 0.25 * Math.sin(clamp(k) * Math.PI));
  }
  return out;
}
/** Leaving: the line lets go of its shape and runs down `road`. The point nearest to the road goes first and pulls the rest along. */
export function runDown(p: Dot[], road: readonly Dot[], v: number): Dot[] {
  if (v <= 0) return p; const n = p.length, flip = p[0].y > p[n - 1].y; for (let i = 0; i < n; i++) { const s = i / (n - 1), lead = flip ? 1 - s : s, g = road[flip ? n - 1 - i : i], k = ramp(v, (1 - lead) * 0.35, 0.65 + (1 - lead) * 0.35); p[i].x = mix(p[i].x, g.x, k); p[i].y = mix(p[i].y, g.y, k); p[i].w = mix(p[i].w, g.w, k); }
  return p;
}
/** How thick the ink is at a given speed, in pixels per millisecond: slow and heavy, fast and thin. */
export const inkAt = (speed: number, big: number) => big * (0.42 + 0.58 / (1 + speed * 0.9));
