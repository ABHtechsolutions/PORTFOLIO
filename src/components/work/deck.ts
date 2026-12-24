/** Four cards on one track. The picture depends only on two neighbours and `q` between them, so it can turn round at any moment and never skips or loses a card. */
export const MOVE = 0.9;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How far the cards have moved: first only effort, then a glide, then a soft stop. */
export const glide = (q: number) => { const t = clamp((q - 0.13) / 0.87); return t * t * t * (t * (t * 6 - 15) + 10); };

export class Deck {
  at = 0; goal = 0; pair: [number, number] | null = null; q = 0; rate = 0; /** Seconds since the last card came to rest. */ calm = 0; private direct = false;
  constructor(readonly n: number) {}
  /** `direct` goes straight to a card picked from the list; scrolling passes every card on the way. */
  go(k: number, direct = false) { this.goal = clamp(Math.round(k), 0, this.n - 1); this.direct = direct; }
  /** At once, for when nobody is looking. */
  jump() { this.at = this.goal; this.pair = null; this.q = this.rate = 0; }
  /** `held` below 1 slows the start until both hands are back on the card. */
  step(dt: number, held = 1) {
    if (!this.pair) {
      if (this.goal === this.at) { this.calm += dt; this.rate = 0; return; }
      const to = this.direct ? this.goal : this.at + Math.sign(this.goal - this.at); this.pair = to > this.at ? [this.at, to] : [to, this.at]; this.q = to > this.at ? 0 : 1; this.rate = 0; this.calm = 0;
    }
    const [lo, hi] = this.pair, end = this.goal >= hi ? 1 : this.goal <= lo ? 0 : this.goal - lo < hi - this.goal ? 0 : 1, left = Math.abs(this.goal - (end ? hi : lo)), pace = ((end ? 1 : -1) * (1 + Math.min(1, this.direct ? 0 : left * 0.7))) / MOVE;
    this.rate += (pace - this.rate) * (1 - Math.exp(-dt * 22)); this.q = clamp(this.q + this.rate * dt * held);
    if (this.q === end) { this.at = end ? hi : lo; this.pair = null; this.calm = 0; if (this.at === this.goal) this.direct = false; }
  }
  /** Where card `i` is: 0 in the centre, -1 out on the left, 1 out on the right. */
  place(i: number) { if (!this.pair) return Math.sign(i - this.at); const [lo, hi] = this.pair, e = glide(this.q); return i === lo ? -e : i === hi ? 1 - e : i < lo ? -1 : i > hi ? 1 : this.goal >= hi ? -1 : 1; }
  /** The card that counts as current, for the folder list. */
  get now() { return this.goal; }
  /** 1 pulls to the left, -1 pushes back to the right, 0 stands still. */
  get pull() { return this.pair ? clamp(this.rate * MOVE, -1, 1) * soft(0, 0.12, this.q) * (1 - soft(0.86, 1, this.q)) : 0; }
}
