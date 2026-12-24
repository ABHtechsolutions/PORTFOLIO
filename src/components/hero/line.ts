/** The one line of the hero: from the word IDEA, once around, behind the person, out in front of the arm, and around a small website window. */
export type Pt = [number, number];
export type Rect = { x: number; y: number; w: number; h: number };
const n = (v: number) => v.toFixed(1);
/** A soft curve through all points. */
export function smooth(p: Pt[]): string {
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c; d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`; }
  return d;
}
/** Straight ways with round corners. */
export function corners(p: Pt[], r: number): string {
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) { const b = p[i], cut = (q: Pt): Pt => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, k = Math.min(r, l / 2) / l; return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k]; }, a = cut(p[i - 1]), c = cut(p[i + 1]); d += `L${n(a[0])} ${n(a[1])}Q${n(b[0])} ${n(b[1])} ${n(c[0])} ${n(c[1])}`; }
  const e = p[p.length - 1]; return d + `L${n(e[0])} ${n(e[1])}`;
}
/** Around the window, beginning and ending at the middle of its left side. */
export function frame(w: Rect, r = 12): string { const { x, y } = w, X = x + w.w, Y = y + w.h, m = y + w.h / 2; return `L${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}L${n(X - r)} ${n(y)}Q${n(X)} ${n(y)} ${n(X)} ${n(y + r)}L${n(X)} ${n(Y - r)}Q${n(X)} ${n(Y)} ${n(X - r)} ${n(Y)}L${n(x + r)} ${n(Y)}Q${n(x)} ${n(Y)} ${n(x)} ${n(Y - r)}L${n(x)} ${n(m)}`; }

/** The box of the person is 1.32 wide and 1.12 high in their own world; these are places in it, from 0 to 1. */
export const BOX = { w: 1.32, h: 1.12, /** where the middle of the person is */ mid: 0.43 };
/** All measures in pixels, from the top left of the hero. */
export type Places = { tag: Rect; man: Rect; go: Rect; /** the height between the heading and the text below it */ gap: number; width: number; height: number; phone: boolean };
export function route({ tag, man, go, gap, width, height, phone }: Places) {
  const at = (x: number, y: number): Pt => [man.x + man.w * x, man.y + man.h * y];
  const [wx, wy] = at(phone ? 0.7 : 0.735, phone ? 0.69 : 0.62), win: Rect = { x: wx, y: wy, w: Math.min(man.w * (phone ? 0.25 : 0.235), width - wx - (phone ? 14 : 26)), h: man.h * 0.19 }, end: Pt = [win.x, win.y + win.h / 2];
  // it leaves the word to the left and runs below the heading, so it never crosses a letter
  const left = tag.x, side = left - Math.min(phone ? 9 : 26, left * 0.5), from: Pt = [left + 4, tag.y + tag.h * 0.66], behind = at(BOX.mid, 0.69), out = at(0.575, 0.655), r = phone ? 18 : Math.max(26, Math.min(58, man.w * 0.062));
  const flow = (a: Pt, b: Pt) => { const m = (b[0] - a[0]) * 0.5; return `C${n(a[0] + m)} ${n(a[1])} ${n(b[0] - m)} ${n(b[1])} ${n(b[0])} ${n(b[1])}`; };
  let way: string;
  if (phone) { // round the text, then down the left side of the person
    const right = width - 13, under = go.y + go.h + 18, y = man.y + man.h * 0.5, ahead = Math.max(under + 60, y);
    way = corners([from, [side, from[1]], [side, gap], [right, gap], [right, under], [13, under], [13, ahead]], 26) + `A${r} ${r} 0 0 0 ${n(13 + 2 * r)} ${n(ahead)}A${r} ${r} 0 0 0 13 ${n(ahead)}C13 ${n(ahead + (behind[1] - ahead) * 0.8)} ${n(behind[0] * 0.5)} ${n(behind[1])} ${n(behind[0])} ${n(behind[1])}`;
  } else { const [tx, cy] = at(0.135, 0.5), ty = cy + r, start: Pt = [left + tag.w * 0.5, gap]; way = corners([from, [side, from[1]], [side, gap], start], 30) + flow(start, [tx, ty]) + `A${n(r)} ${n(r)} 0 0 0 ${n(tx)} ${n(ty - 2 * r)}A${n(r)} ${n(r)} 0 0 0 ${n(tx)} ${n(ty)}` + flow([tx, ty], behind); }
  const line = way + flow(behind, out) + flow(out, end) + frame(win);
  // further down the page: out of the window and into the next section
  const down = smooth([[win.x + win.w * 0.5, win.y + win.h], [win.x + win.w * 0.55, win.y + win.h + (height - win.y - win.h) * 0.35], [width * 0.62, height - 40], [width * 0.5, height - 4], [width * 0.5, height + 46]]);
  return { line, down, win, front: at(BOX.mid + 0.125, 0)[0] };
}
