/** Uneven lines, as drawn by hand. Worked out from fixed numbers, so server and browser agree. */
type P = [number, number];
const r = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) - 0.5; }, f = (v: number) => v.toFixed(1);

/** One stroke from a to b that bends a little and never ends exactly where it should. */
export function stroke([ax, ay]: P, [bx, by]: P, seed: number, wild = 1) {
  const l = Math.hypot(bx - ax, by - ay) || 1, k = Math.min(3.4, 1 + l / 130) * wild, nx = -(by - ay) / l, ny = (bx - ax) / l, over = 2.4 * wild, ux = (bx - ax) / l, uy = (by - ay) / l;
  const at = (t: number, n: number): P => { const d = r(seed + n) * 2 * k; return [ax + (bx - ax) * t + nx * d, ay + (by - ay) * t + ny * d]; };
  const a = at(0, 1), b = at(0.34, 2), c = at(0.67, 3), d = at(1, 4), s = r(seed + 5) * 2 * over, e = r(seed + 6) * 2 * over;
  return `M${f(a[0] - ux * s)} ${f(a[1] - uy * s)}C${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])} ${f(d[0] + ux * e)} ${f(d[1] + uy * e)}`;
}
/** A box of four strokes, gone over twice. */
export function box(x: number, y: number, w: number, h: number, seed: number, times = 2) {
  let d = ""; for (let n = 0; n < times; n++) { const s = seed * 17 + n * 40; d += stroke([x, y], [x + w, y], s) + stroke([x + w, y], [x + w, y + h], s + 9) + stroke([x + w, y + h], [x, y + h], s + 18) + stroke([x, y + h], [x, y], s + 27); } return d;
}
/** The same box as one closed shape, for cut-out paper. */
export function cut(x: number, y: number, w: number, h: number, seed: number, k = 5) { const j = (n: number) => r(seed * 13 + n) * 2 * k; return `M${f(x + j(1))} ${f(y + j(2))}L${f(x + w * 0.5)} ${f(y + j(3) * 0.4)}L${f(x + w + j(4))} ${f(y + j(5))}L${f(x + w + j(6))} ${f(y + h + j(7))}L${f(x + j(8))} ${f(y + h + j(9))}Z`; }
/** Back and forth over something that is not wanted. */
export function scratch(x: number, y: number, w: number, h: number, seed: number, times = 5) { let d = ""; for (let n = 0; n <= times; n++) { const X = x + (w * n) / times + r(seed + n) * 5, Y = n % 2 ? y - h / 2 : y + h / 2; d += `${n ? "L" : "M"}${f(X)} ${f(Y + r(seed + n + 50) * 6)}`; } return d; }
/** A turn and a bit around the box (x, y, w, h), as a marker does it: it starts and ends in different places. */
export function ring(x: number, y: number, w: number, h: number) {
  const cx = x + w / 2, cy = y + h / 2, n = 26, pts: P[] = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = -2.35 + t * Math.PI * 2.2, g = 1 + 0.07 * (t - 0.4) + 0.025 * Math.sin(a * 2 + 1); return [cx + (Math.cos(a) * w * g) / 2 + 5 * t, cy + (Math.sin(a) * h * g) / 2 + 3 * Math.sin(t * 5)]; });
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`; for (let i = 1; i < n; i++) d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f((pts[i][0] + pts[i + 1][0]) / 2)} ${f((pts[i][1] + pts[i + 1][1]) / 2)}`; return d;
}
/** The top edge of a page torn out of a notebook, from x to X at about height y, with its half-open holes. */
export function torn(x: number, X: number, y: number) {
  const holes = 15, w = (X - x) / holes; let d = `M${f(x)} ${f(y)}`;
  for (let i = 0; i < holes; i++) { const a = x + i * w, open = r(i + 80) > -0.18, c = a + w / 2; for (let k = 1; k <= 3; k++) d += `L${f(a + (w * 0.29 * k) / 3)} ${f(y + r(i * 7 + k) * 7)}`; d += open ? `L${f(c - 5)} ${f(y + 9)}A9 9 0 1 0 ${f(c + 5)} ${f(y + 9)}` : `L${f(c)} ${f(y + 3)}`; for (let k = 0; k < 3; k++) d += `L${f(a + w * (0.71 + 0.14 * k))} ${f(y + r(i * 11 + k + 30) * 8)}`; }
  return `${d}L${f(X)} ${f(y)}`;
}
