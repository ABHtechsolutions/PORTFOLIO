import { clamp, dice, mix, step } from "./sculpt";

/** What a face is doing on top of the plain person. All values add up; 0 is at rest. */
export type Face = { smile: number; open: number; round: number; /** both brows up */ brow: number; /** the inner ends together and down */ knit: number; /** one brow higher than the other */ skew: number; /** above 0 the lids come down, below 0 the eyes open wide */ lids: number; /** head: down, and to the side */ nod: number; lean: number; lookX: number; lookY: number };
export const STILL: Face = { smile: 0, open: 0, round: 0, brow: 0, knit: 0, skew: 0, lids: 0, nod: 0, lean: 0, lookX: 0, lookY: 0 };
export type Feeling = "calm" | "curious" | "happy" | "surprised" | "thinking" | "laughing" | "shy";
/** Brows, lids, cheeks and mouth always move together. */
export const FEELINGS: Record<Feeling, Partial<Face>> = {
  calm: { lids: 0.12 }, curious: { brow: 0.55, skew: 0.8, lean: 0.11, smile: 0.12, lids: -0.15, nod: -0.04 }, happy: { smile: 0.55, brow: 0.3, lids: 0.22 }, surprised: { brow: 1.1, open: 0.32, round: 0.55, lids: -0.55, smile: -0.35, nod: -0.07 },
  thinking: { knit: 0.75, skew: 0.35, lookX: -0.55, lookY: 0.7, smile: -0.2, lean: -0.07, lids: 0.1 }, laughing: { smile: 0.8, open: 0.62, lids: 0.6, brow: 0.45, nod: -0.08 }, shy: { smile: 0.35, lookX: 0.5, lookY: -0.75, lean: 0.12, nod: 0.15, lids: 0.35, brow: 0.25 },
};
export type Habit = "hair" | "watch" | "glasses" | "stretch" | "fold" | "chin" | "prop";
/** What the head and the eyes do while the hands are busy. */
const WITH: Record<Habit, Partial<Face>> = { hair: { lean: -0.07, lookX: 0.25, smile: 0.12 }, watch: { lookX: -0.3, lookY: -0.95, nod: 0.24, brow: 0.2 }, glasses: { lids: 0.35, nod: 0.05 }, stretch: { lids: 0.65, open: 0.24, nod: -0.12, lean: 0.06 }, fold: { smile: 0.1, lean: 0.05 }, chin: { ...FEELINGS.thinking }, prop: { lookX: 0.75, lookY: -0.35, nod: 0.08, smile: 0.25, brow: 0.3 } };
const LONG: Record<Habit, number> = { hair: 1.5, watch: 1.5, glasses: 0.75, stretch: 1.5, fold: 4.2, chin: 2.6, prop: 1.8 };

const IN = 0.62, OUT = 0.7;
/** From nothing to full and back: a small move the other way first, a little too far, and a soft settle. */
export function ease(t: number, hold: number): number {
  if (t <= 0 || t >= IN + hold + OUT) return 0; if (t < 0.13) return -0.055 * Math.sin((t / 0.13) * Math.PI);
  if (t < IN) { const k = (t - 0.13) / (IN - 0.13); return step(0, 0.72, k) * (1 + 0.05 * Math.sin(clamp((k - 0.6) / 0.4) * Math.PI)); }
  if (t < IN + hold) return 1; const k = (t - IN - hold) / OUT; return 1 - step(0, 1, k) - 0.03 * Math.sin(clamp((k - 0.7) / 0.3) * Math.PI);
}
/** Feelings and habits of one person, at uneven moments. `seed` keeps two people from ever doing the same at the same time. */
export class Life {
  private r: () => number; private t = 0; private feel: { f: Feeling; at: number; hold: number } | null = null; private next: number; private act: { h: Habit; at: number; hold: number } | null = null; private nextAct: number; private quit = 0; private last = ""; private lastAct = ""; readonly face: Face = { ...STILL }; habit: { h: Habit; k: number; t: number } | null = null;
  constructor(seed: number, private habits: Habit[]) { this.r = dice(Math.round(seed * 977) + 13); this.next = 1.5 + this.r() * 5; this.nextAct = 4 + this.r() * 9; }
  private pick<T extends string>(from: readonly T[], not: string) { const all = from.filter((x) => x !== not); return (all.length ? all : from)[Math.floor(this.r() * (all.length || from.length))]; }
  /** `busy`: the hands are needed for something else. `quiet`: the face is, too. */
  update(dt: number, busy = false, quiet = false) {
    const t = (this.t += dt), out = Object.assign(this.face, STILL), add = (f: Partial<Face>, k: number) => { for (const n in f) out[n as keyof Face] += (f[n as keyof Face] ?? 0) * k; };
    if (!this.feel && t > this.next && !quiet) { const f = this.pick(["calm", "curious", "happy", "surprised", "thinking", "laughing", "shy", "happy", "curious"] as const, this.last); this.last = f; this.feel = { f, at: t, hold: f === "surprised" ? 0.6 : 1.1 + this.r() * 1.6 }; }
    if (this.feel) { const { f, at, hold } = this.feel, k = ease(t - at, hold); if (t - at > IN + hold + OUT) { this.feel = null; this.next = t + 2.5 + this.r() * 6; } else { add(FEELINGS[f], k * (quiet ? 0.3 : 1)); if (f === "laughing") { out.open += 0.16 * k * Math.sin(t * 19); out.nod += 0.035 * k * Math.sin(t * 19); } } }
    if (!this.act && !busy && t > this.nextAct && this.habits.length) { const h = this.pick(this.habits, this.lastAct); this.lastAct = h; this.act = { h, at: t, hold: LONG[h] * (0.8 + this.r() * 0.5) }; this.quit = 0; }
    this.habit = null;
    if (this.act) { const { h, at, hold } = this.act, u = t - at; if (busy) this.quit = Math.min(1, this.quit + dt / 0.24); const k = ease(u, hold) * (1 - step(0, 1, this.quit)); if (u > IN + hold + OUT || this.quit >= 1) { this.act = null; this.nextAct = t + 7 + this.r() * 11; } else { this.habit = { h, k, t: u }; add(WITH[h], Math.max(0, k)); } }
    return out;
  }
}

// ---------- speaking ----------
type Mouth = { open: number; round: number; wide: number };
const M = (open: number, round: number, wide: number): Mouth => ({ open, round, wide }), SHUT = M(0, 0, 0);
const SHAPES: Record<string, Mouth> = { a: M(0.85, 0, 0.2), e: M(0.42, 0, 0.55), i: M(0.3, 0, 0.7), y: M(0.28, 0, 0.6), o: M(0.6, 0.75, 0), u: M(0.28, 1, 0), w: M(0.18, 1, 0), q: M(0.2, 0.8, 0), m: SHUT, b: SHUT, p: SHUT, f: M(0.06, 0, 0.1), v: M(0.06, 0, 0.1), l: M(0.34, 0, 0.2), r: M(0.24, 0.45, 0), s: M(0.12, 0, 0.4), z: M(0.12, 0, 0.4), t: M(0.16, 0, 0.25), d: M(0.18, 0, 0.25), n: M(0.16, 0, 0.2), h: M(0.4, 0, 0.1) };
const LETTER = 0.062, WORD = 0.07, PAUSE = 0.3;
export type Speech = { at: number[]; shape: Mouth[]; secs: number };
/** The shapes a mouth goes through while saying a text, with a breath at every full stop and comma. */
export function speech(text: string): Speech { const at = [0], shape = [SHUT]; let t = 0.06; for (const c of text.toLowerCase()) { if (/[.,!?;:]/.test(c)) { at.push(t); shape.push(SHUT); t += PAUSE; at.push(t); shape.push(SHUT); } else if (/\s/.test(c)) t += WORD; else if (/\p{L}|\d/u.test(c)) { at.push(t); shape.push(SHAPES[c] ?? M(0.2, 0.1, 0.15)); t += LETTER; } } at.push(t + 0.08); shape.push(SHUT); return { at, shape, secs: t + 0.08 }; }
export function mouthAt(s: Speech, t: number): Mouth { if (t <= 0 || t >= s.secs) return SHUT; let i = 1; while (i < s.at.length - 1 && s.at[i] <= t) i++; const k = step(s.at[i - 1], Math.max(s.at[i], s.at[i - 1] + 1e-3), t), a = s.shape[i - 1], b = s.shape[i]; return M(mix(a.open, b.open, k), mix(a.round, b.round, k), mix(a.wide, b.wide, k)); }
