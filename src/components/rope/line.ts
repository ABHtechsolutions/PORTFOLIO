/** The line of the menu and the way somebody moves on it. Plain numbers, so it can be tested without a browser. */
export type Line = { x0: number; x1: number; y: number };
/** How far the line hangs down at `x` when somebody stands at `at` and pushes it down by `dip`; `pluck` is a string that swings up and down. */
export function hang(l: Line, x: number, at: number, dip: number, pluck = 0) {
  const w = Math.max(1, l.x1 - l.x0), s = Math.min(1, Math.max(0, (x - l.x0) / w)), a = Math.min(0.999, Math.max(0.001, (at - l.x0) / w)), tent = s <= a ? s / a : (1 - s) / (1 - a);
  return l.y + dip * (tent * 0.82 + tent * tent * 0.18) + pluck * Math.sin(s * Math.PI * 2);
}
/** Somebody in the middle pushes the line down the most, close to an end hardly at all. */
export const dipAt = (l: Line, at: number, most: number) => { const w = Math.max(1, l.x1 - l.x0), a = Math.min(1, Math.max(0, (at - l.x0) / w)); return most * Math.min(1, w / 260) * Math.sqrt(4 * a * (1 - a)); };
export function draw(l: Line, from: number, to: number, at: number, dip: number, pluck: number) {
  const n = 44, xs: number[] = []; for (let i = 0; i <= n; i++) xs.push(from + ((to - from) * i) / n); if (at > from && at < to) { xs.push(at); xs.sort((a, b) => a - b); }
  return xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${hang(l, x, at, dip, pluck).toFixed(2)}`).join("");
}
/** One step in time of the walk to `to`: quick when far away, soft at the end. Never further behind than a short moment. */
export function walk(x: number, v: number, to: number, dt: number) {
  const w = 13, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { v += (w * w * (to - x) - 2 * w * v) * h; x += v * h; } return Math.abs(to - x) < 0.3 && Math.abs(v) < 4 ? { x: to, v: 0 } : { x, v };
}
/** The word that is nearest to `x`. */
export const nearest = (at: number[], x: number) => at.reduce((b, v, i) => (Math.abs(v - x) < Math.abs(at[b] - x) ? i : b), 0);
