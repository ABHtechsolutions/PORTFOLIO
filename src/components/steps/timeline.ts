/** The steps section as one value: how far the page has scrolled, in screens. The same number always gives the same picture, so scrolling back undoes everything. */
export const INTRO = 1.15, EACH = 0.85, END = 0.85, TOTAL = INTRO + EACH * 4 + END;
export type View = { away: number; night: number; cards: number; fly: number[]; focus: number[]; play: number[]; all: number; walk: number; go: number };
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (v: number, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TURN = 0.17; // half of the time in which one card hands over to the next

/** Desktop and tablet: the stage is pinned and `s` runs from 0 to TOTAL. */
export function viewAt(s: number): View {
  const at = (i: number) => INTRO + i * EACH, all = ease(s, at(4) - TURN, at(4) + TURN);
  const focus = [0, 1, 2, 3].map((i) => (i ? ease(s, at(i) - TURN, at(i) + TURN) : ease(s, at(0) - 0.3, at(0))) * (1 - ease(s, at(i + 1) - TURN, at(i + 1) + TURN)));
  let walk = -1 + ease(s, 0.72, at(0) + 0.06); for (let i = 1; i < 4; i++) walk += ease(s, at(i) - 0.3, at(i) + 0.22);
  return { away: ease(s, 0.04, 0.42), night: ease(s, 0.3, 0.8), cards: ease(s, 0.42, 0.9), fly: [0, 1, 2, 3].map((i) => clamp((s - 0.12 - i * 0.05) / 0.86)), focus: focus.map((f) => Math.max(f, all)), play: [0, 1, 2, 3].map((i) => clamp((s - at(i) + 0.04) / (EACH * 0.72))), all, walk, go: ease(s, at(4) + 0.02, at(4) + 0.3) };
}
export type Rect = { top: number; height: number };
/** Phone: nothing is pinned. Every card follows its own place on the screen. */
export function viewOf(vh: number, intro: Rect, cards: Rect[], foot: Rect): View {
  const out = -intro.top / vh, mid = vh * 0.5, last = ease(vh - foot.top, 0, foot.height * 0.7);
  const focus = cards.map((r) => ease(1 - Math.abs(r.top + r.height / 2 - mid) / (r.height + 30), 0.36, 0.64)), up = (r: Rect, a: number, b: number) => clamp((a * vh - r.top) / ((a - b) * vh));
  return { away: ease(out, 0.1, 0.5), night: ease(out, 0.22, 0.6), cards: 1, fly: cards.map((r) => up(r, 0.96, 0.52)), focus: focus.map((f) => Math.max(f, last)), play: cards.map((r) => up(r, 0.62, 0.24)), all: last, walk: 3, go: 1 };
}
