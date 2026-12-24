import gsap from "gsap";
import type { GuideConfig } from "@/data/guide";
import type { CharacterConfig } from "@/components/characters/config";
import { restOf } from "@/components/characters/motion";
import { reach, STORY0, type Look, type Pose, type Story } from "@/components/characters/rig";
import { findSpot, hits, readSolids, type Box, type Spot } from "@/lib/free-space";
import { confetti } from "./confetti";
import { Fx } from "./fx";
import { SIGNATURES } from "./signatures";

/** Feet position on screen, size in pixels per scene unit, opacity. */
export type Place = { x: number; y: number; u: number; o: number };
/** Extra objects: the held-up project and the signature move's cart. */
export type Stagecraft = { board: number; cart: number; cartX: number; cartY: number; dir: 1 | -1;
  /** The signature object: visible 0..1, position, size, turn, and two free values its own timeline uses. */
  item: number; ix: number; iy: number; iz: number; is: number; ir: number; a: number; b: number; story: Story };
export const newCraft = (): Stagecraft => ({ board: 0, cart: 0, cartX: 1.45, cartY: 0, dir: 1, item: 0, ix: 0, iy: 0, iz: 0, is: 1, ir: 0, a: 0, b: 0, story: { ...STORY0 } });
export const CAM_Y = 1.45;
const W = 1.75, H = 2.75; // standing figure, in scene units
const DESK = [86, 74, 62, 52, 44], PHONE = [34, 28];

/** Higher numbers win. A weaker action never interrupts a stronger one. */
const P = { idle: 1, section: 2, hover: 3, click: 4, form: 5, big: 6 } as const;

export type Panel = { text: string; id: number } | null;
type Opts = { guide: GuideConfig; config: CharacterConfig; pose: Pose; place: Place; craft: Stagecraft; look: { current: Look }; still: boolean; phone: boolean; site: HTMLElement; root: HTMLElement; onPanel: (p: Panel) => void; /** Called when the guide comes or goes, so it is only drawn while it can be seen. */ onSeen: (v: boolean) => void };

/** Runs one guide: where it stands, what it looks at and what it does. It only reads the page and never changes it. */
export class Director {
  private o: Opts; private R: Pose; private solids: Box[] = [];
  private act: gsap.core.Timeline | null = null; private prio = 0;
  private move: gsap.core.Timeline | null = null; private spot: Spot | null = null;
  private aim: Element | null = null; private eyes: Element | null = null; private mouse: { x: number; y: number } | null = null;
  private zone: Element | null = null; private zoneName = ""; private field: string | null = null;
  private lastScroll = 0; private lastInput = performance.now(); private lastRead = 0; private lastAim = 0; private idleDone = false; private lastY = 0;
  private said: Set<string>; private bubble: { until: number; id: number } | null = null; private n = 0; private tip = 0;
  private off: (() => void)[] = []; private dead = false; private hoverT = 0; private greeted = false; private path = "/"; private entered = false; private backstage = false; private fx: Fx; private hiding = false; private shown = false; private approving = false;

  constructor(o: Opts) {
    this.o = o; this.R = restOf(o.config); this.fx = new Fx(o.site, () => readSolids(o.site), o.config.accent, o.config.accentDark);
    try { this.said = new Set(JSON.parse(sessionStorage.getItem("abh-guide-said") ?? "[]")); } catch { this.said = new Set(); }
    this.listen(); const tick = () => this.tick(); gsap.ticker.add(tick); this.off.push(() => gsap.ticker.remove(tick));
  }
  destroy() { this.dead = true; this.fx.clear(); this.off.forEach((f) => f()); this.act?.kill(); this.move?.kill(); gsap.killTweensOf([this.o.pose, this.o.place, this.o.craft]); }

  /** A new page: walk in again and greet. */
  page(path: string) {
    this.path = path; this.stop(); this.move?.kill(); this.zone = null; this.zoneName = ""; this.spot = null; this.greeted = false; this.entered = false; this.field = null; this.aim = null;
    this.o.place.o = 0; this.o.onPanel(null); this.bubble = null; this.lastInput = performance.now(); this.idleDone = false; this.lastY = scrollY;
    gsap.delayedCall(0.75, () => { if (!this.dead && this.path === path) this.entered = true; });
  }
  get visible() { return this.o.place.o > 0.02; }

  // ---------- speech ----------
  private say(text: string | undefined, secs = 4.2, again = false) {
    if (!text || (!again && this.said.has(text))) return;
    const id = ++this.n; this.said.add(text); try { sessionStorage.setItem("abh-guide-said", JSON.stringify([...this.said])); } catch { /* fine */ }
    this.bubble = { until: performance.now() + secs * 1000, id }; this.o.onPanel({ text, id });
  }
  /** Places the speech panel in free space next to the head. Returns false when there is no room. */
  fitPanel(el: HTMLElement): boolean {
    const { x, y, u } = this.o.place, top = y - H * u;
    for (const w of this.o.phone ? [180, 140] : [200, 160, 124, 104]) {
      el.style.maxWidth = `${w}px`; const b = el.offsetWidth, h = el.offsetHeight, side = (W * u) / 2 + 6;
      for (const [l, t] of [[x - b / 2, top - h - 6], [x - side - b, top + 8], [x + side, top + 8], [x - side - b, y - h], [x + side, y - h]]) {
        const L = Math.min(Math.max(8, l), innerWidth - b - 8), T = t, box = { l: L, t: T, r: L + b, b: T + h }, me = { l: x - (W * u) / 2 + 8, t: top, r: x + (W * u) / 2 - 8, b: y };
        if (T < 76 || T + h > innerHeight - 6 || hits(box, this.solids, 4) || hits(box, [me])) continue;
        el.style.transform = `translate(${Math.round(L)}px,${Math.round(T)}px)`; return true;
      }
    }
    return false;
  }

  // ---------- poses ----------
  private play(p: number, build: (tl: gsap.core.Timeline) => void, hold = false) {
    if (p < this.prio || (this.act && p === P.idle)) return false;
    this.drop(); this.act?.kill(); this.prio = p; this.aim = null; this.hiding = false; this.approving = false; gsap.killTweensOf(this.o.craft);
    const tl = gsap.timeline({ onComplete: () => { if (!hold && this.act === tl) { this.flying = false; this.rest(true); } } }); this.act = tl;
    this.clearProps(tl); build(tl); if (this.o.still) tl.progress(1);
    return true;
  }
  private clearProps(tl: gsap.core.Timeline) { tl.to(this.o.craft, { board: 0, cart: 0, item: 0, duration: 0.2 }, 0); }
  /** Ends a signature move early: page effects go at once and a flying guide comes back down. */
  private drop() {
    this.fx.clear(); const s = this.spot, p = this.o.place; if (this.flying && s && this.visible) gsap.to(p, { y: s.y, duration: 0.35, ease: "power2.in", overwrite: "auto" }); this.flying = false;
  }
  private flying = false;
  private to(tl: gsap.core.Timeline, v: Partial<Pose>, at: number, d = 0.4, ease = "power3.out") { tl.to(this.o.pose, { ...v, duration: d, ease, overwrite: "auto" }, at); }
  private stop(done = false) { if (!done) this.drop(); this.act?.kill(); this.act = null; this.prio = 0; this.aim = null; this.eyes = null; this.hiding = false; this.approving = false; }
  private rest(done = false) {
    if (done) { this.act = null; } this.stop(done); const { walk: _w, stride: _s, turn: _t, ...r } = this.R; void _w; void _s; void _t;
    gsap.to(this.o.pose, { ...r, turn: this.move?.isActive() ? this.o.pose.turn : 0, duration: this.o.still ? 0 : 0.5, ease: "power3.out", overwrite: "auto" }); gsap.to(this.o.craft, { board: 0, cart: 0, item: 0, duration: 0.3 });
  }
  private jump(tl: gsap.core.Timeline, at: number, h = 0.3) {
    this.to(tl, { squash: 0.1 }, at, 0.13, "power2.in"); this.to(tl, { squash: -0.05, jump: h }, at + 0.13, 0.26, "power2.out");
    this.to(tl, { jump: 0, squash: 0.08 }, at + 0.4, 0.22, "power2.in"); this.to(tl, { squash: 0 }, at + 0.62, 0.45, "elastic.out(1,0.5)");
  }
  /** Arm angles for pointing at an element; the parcel moves to the other arm. */
  private pointing(el: Element): Partial<Pose> {
    const r = el.getBoundingClientRect(), { x, y, u } = this.o.place, dx = r.left + r.width / 2 - x, cy = Math.min(innerHeight, Math.max(70, r.top + Math.min(r.height / 2, 60))), dy = y - 0.95 * u - cy, side = dx >= 0 ? 1 : -1;
    const a = Math.min(0.95, Math.max(-0.7, Math.atan2(dy, Math.abs(dx)))), hand = reach(side, side * (0.3 + Math.cos(a) * 0.6), 0.91 + Math.sin(a) * 0.6, 0.2), c = this.R;
    return { ...hand, propX: -side * 0.13, propY: 0, propSpin: side * 0.25, ...(side === 1 ? { armRx: c.armRx - 0.08, armRz: c.armRz, elbRx: c.elbRx, armRs: 1 } : { armLx: c.armLx - 0.08, armLz: c.armLz, elbLx: c.elbLx, armLs: 1 }), turn: side * 0.28, smile: 0.7 };
  }
  private pointAt(el: Element, p: number, secs: number, line?: string) {
    if (!this.play(p, (tl) => { this.to(tl, this.pointing(el), 0, 0.45, "back.out(1.6)"); tl.to({}, { duration: secs }); })) return;
    this.aim = el; this.eyes = el; if (line) this.say(line);
  }

  // ---------- reactions ----------
  private greet() {
    const g = this.o.guide.greet, a = this.path.split("/").filter(Boolean), k = !a.length || a[0] === "for" ? "home" : a[0] === "services" ? (a[1] ? "service" : "services") : a[0] === "work" ? (a[1] ? "project" : "work") : (a[0] as keyof typeof g);
    this.greeted = true;
    this.play(P.click, (tl) => { this.to(tl, { ...reach(-1, -0.72, 1.32, 0.15), propX: 0.11, propSpin: -0.3, headZ: 0.09, smile: 1, light: 1 }, 0, 0.5, "back.out(1.6)"); tl.to(this.o.pose, { armRz: "+=0.35", duration: 0.22, ease: "sine.inOut", yoyo: true, repeat: 5 }, 0.45); tl.to({}, { duration: 0.5 }); });
    this.say(g[k as keyof typeof g]);
  }
  private enterZone(el: Element, name: string) {
    this.zone = el; this.zoneName = name; if (!this.greeted || this.o.still && name === "hero") return;
    const { guide: g, site } = this.o, z = g.zones;
    if (name === "services") { const t = el.matches("section") ? el.querySelector(`[data-guide-service="${g.service}"]`) : null; if (t) this.pointAt(t, P.section, 3.2, z.services); else this.nod(el); }
    else if (name === "work") this.hold(z.work);
    else if (name === "process") { this.say(z.process); }
    else if (name === "idea") { const t = el.querySelector("canvas,svg[role=img]"); if (t) this.pointAt(t, P.section, 2, z.idea); }
    else if (name === "why") this.thumbs(P.section, z.why);
    else if (name === "contact") { const t = el.querySelector("a[data-magnetic]"); if (t) this.pointAt(t, P.section, 2.6, z.contact); }
    else if (name === "form") { this.eyes = site.querySelector("form"); this.nod(el); }
    else if (this.path === `/work/${g.project}` && el.querySelector("[data-flip-target]")) this.hold();
    else this.nod(el);
  }
  /** Any other section: turn to its heading and nod. */
  private nod(el: Element) {
    const h = el.querySelector("h1,h2,h3,p"); if (this.play(P.section, (tl) => { this.to(tl, { headX: 0.16, smile: 0.5 }, 0.15, 0.2, "sine.inOut"); this.to(tl, { headX: 0 }, 0.35, 0.2, "sine.inOut"); this.to(tl, { headX: 0.12 }, 0.6, 0.18, "sine.inOut"); this.to(tl, { headX: 0 }, 0.8, 0.25); tl.to({}, { duration: 0.8 }); })) this.eyes = h;
  }
  private hold(line?: string) {
    if (!this.play(P.section, (tl) => {
      this.to(tl, { prop: 0 }, 0, 0.2); tl.to(this.o.craft, { board: 1, duration: 0.5, ease: "back.out(1.7)" }, 0.18);
      this.to(tl, { ...reach(1, 0.58, 0.66, 0.72), ...reach(-1, -0.58, 0.66, 0.72), smile: 1, light: 0.8 }, 0.12, 0.45, "back.out(1.5)"); this.to(tl, { headZ: 0.08 }, 0.6, 0.3); this.to(tl, { headZ: -0.05 }, 1.7, 0.5, "sine.inOut"); tl.to({}, { duration: 2.6 });
    })) return;
    this.say(line);
  }
  private thumbs(p: number, line?: string, then = false) {
    this.play(p, (tl) => { this.to(tl, { ...reach(-1, -0.66, 1.0, 0.42), thumb: 1, propX: 0.12, headZ: 0.08, smile: 1 }, 0, 0.35, "back.out(2)"); tl.to({}, { duration: then ? 0.95 : 1.6 }); if (then) tl.call(() => { this.prio = 0; this.approving = false; this.watch(); }); }); this.approving = then;
    this.say(line, 2.4);
  }
  // ---------- form ----------
  private input() { return this.field ? this.o.site.querySelector<HTMLElement>(`form [name="${this.field}"]`) : null; }
  private watch() {
    const el = this.input(); if (!el) { this.prio = 0; this.rest(); return; }
    if (this.field === "phone") {
      if (this.play(P.form, (tl) => { this.to(tl, { prop: 0 }, 0, 0.15); this.to(tl, { ...reach(1, 0.185, 1.48, 0.62), ...reach(-1, -0.185, 1.48, 0.62), headX: 0, headZ: 0, smile: 0.8 }, 0.05, 0.32, "back.out(1.4)"); }, true)) { this.eyes = null; this.hiding = true; this.say(this.o.guide.form.phone, 3); }
    } else if (this.play(P.form, (tl) => { this.to(tl, { ...this.free(), headX: 0.05, headZ: 0.06, smile: 0.4 }, 0, 0.35); }, true)) { this.eyes = el; this.say(this.o.guide.form.watch, 3); }
  }
  private free(): Partial<Pose> { const { walk: _w, stride: _s, turn: _t, ...r } = this.R; void _w; void _s; void _t; return r; }
  private onForm(type: string, field?: string) {
    const f = this.o.guide.form;
    if (type === "valid") { this.prio = Math.min(this.prio, P.form); this.thumbs(P.form, f.valid, true); }
    else if (type === "error") {
      const el = field ? this.o.site.querySelector(`form [name="${field}"]`) : this.o.site.querySelector("form [role=alert]") ?? this.o.site.querySelector("form button[type=submit]"); if (!el) return;
      this.prio = 0; const right = el.getBoundingClientRect().left + el.clientWidth / 2 > this.o.place.x, s = right ? -1 : 1; // scratch with the hand that is not pointing
      if (this.play(P.big, (tl) => {
        this.to(tl, { ...this.pointing(el), prop: 0, ...reach(s, s * 0.56, 1.76, 0.25), headZ: s * -0.1, smile: 0 }, 0, 0.45, "back.out(1.4)");
        tl.to(this.o.pose, { [s === 1 ? "armLz" : "armRz"]: "+=0.09", duration: 0.13, ease: "sine.inOut", yoyo: true, repeat: 7 }, 0.45); tl.to({}, { duration: 1.4 }); tl.call(() => { this.prio = 0; this.watch(); });
      })) { this.eyes = el; this.say(f.error, 3.4); }
    } else if (type === "sent") {
      this.field = null; this.prio = 0;
      if (this.play(P.big, (tl) => { this.to(tl, { ...reach(1, 0.75, 1.55, 0.2), ...reach(-1, -0.75, 1.55, 0.2), prop: 0, smile: 1, light: 1 }, 0, 0.3, "back.out(1.8)"); this.jump(tl, 0.1, 0.32); this.jump(tl, 1.15, 0.26); tl.to({}, { duration: 0.6 }); })) {
        this.say(f.sent, 4.5); const { x, y, u } = this.o.place;
        if (!this.o.still && this.visible) confetti(x, y - 2.2 * u, [this.o.config.accent, this.o.config.accentDark, "#FFD98A", "#111111", "#FFFFFF"], () => readSolids(this.o.site));
      }
    }
  }
  // ---------- click and idle ----------
  poke() {
    this.lastInput = performance.now(); this.idleDone = false; const t = this.o.guide.tips;
    this.play(P.click, (tl) => { this.to(tl, { smile: 1, light: 1 }, 0, 0.2); this.jump(tl, 0, 0.34); tl.to({}, { duration: 0.3 }); });
    while (this.tip < t.length && this.said.has(t[this.tip])) this.tip++;
    if (this.tip < t.length) this.say(t[this.tip++], 5);
  }
  /** Shop owner: a cart rolls up, the parcel is tossed in, and a new parcel appears. */
  signature() {
    if (this.o.still || !this.visible || this.prio > 0) return false;
    const c = this.o.craft, p = this.o.place, room = (dir: 1 | -1) => !hits(dir === 1 ? { l: p.x, r: p.x + 2.1 * p.u, t: p.y - 2.75 * p.u, b: p.y } : { l: p.x - 2.1 * p.u, r: p.x, t: p.y - 2.75 * p.u, b: p.y }, this.solids, 4) && (dir === 1 ? p.x + 2.1 * p.u < innerWidth : p.x - 2.1 * p.u > 0);
    const dir = this.o.phone ? null : room(1) ? 1 : room(-1) ? -1 : null;
    const sig = this.o.guide.signature;
    if (sig !== "parcel-cart") {
      let rise = 0; while (rise < 320 && !hits(this.box({ ...p, y: p.y - rise - 12 }), this.solids, 6) && p.y - rise - H * p.u > 90) rise += 12;
      const played = this.play(P.idle + 1, (tl) => SIGNATURES[sig]({ tl, pose: this.o.pose, craft: c, place: p, rest: this.free(), dir, fx: this.fx, rise: Math.max(24, rise), colors: [this.o.config.accent, this.o.config.accentDark, "#FFD98A", "#FFFFFF"], to: (v, at, d, ease) => this.to(tl, v, at, d, ease), jump: (at, h) => this.jump(tl, at, h), solids: () => readSolids(this.o.site) }));
      this.flying = sig === "rocket-ride"; return played;
    }
    if (!dir) { // no space for the cart: toss and catch on the spot
      return this.play(P.idle + 1, (tl) => { this.to(tl, { armLx: 0, armLz: 2.4, elbLx: -0.25, armRx: 0, armRz: -2.4, elbRx: -0.25, smile: 1 }, 0.12, 0.35, "back.out(1.6)"); tl.to(this.o.pose, { propY: 1.2, propZ: -0.2, propSpin: Math.PI, duration: 0.42, ease: "power2.out" }, 0.1).to(this.o.pose, { propY: 0, propZ: 0, propSpin: Math.PI * 2, duration: 0.42, ease: "power2.in" }, 0.55); this.to(tl, { armLx: this.R.armLx, armLz: this.R.armLz, elbLx: this.R.elbLx, armRx: this.R.armRx, armRz: this.R.armRz, elbRx: this.R.elbRx }, 0.72, 0.3); tl.set(this.o.pose, { propSpin: 0 }); });
    }
    return this.play(P.idle + 1, (tl) => {
      Object.assign(c, { dir, cartX: 1.9, cartY: 0 });
      tl.to(c, { cart: 1, duration: 0.45, ease: "back.out(1.6)", overwrite: "auto" }, 0.3).to(c, { cartX: 1.45, duration: 0.6, ease: "power3.out" }, 0.3);
      this.to(tl, { turn: dir * 0.55, headZ: -dir * 0.05, smile: 0.7 }, 0.5, 0.45);
      this.to(tl, { propY: -0.1, propX: -dir * 0.1, squash: 0.07 }, 1.05, 0.28, "power2.in"); // wind up
      this.to(tl, { ...reach(1, 0.3 + dir * 0.35, 1.35, 0.45), ...reach(-1, -0.3 + dir * 0.35, 1.35, 0.45), squash: -0.03 }, 1.33, 0.25, "power3.out");
      // the prop lives in body space, which is turned by `turn`: undo that turn so it lands inside the cart
      const a = dir * 0.55, tx = dir * 1.45, tz = 0.1, lx = tx * Math.cos(a) - tz * Math.sin(a), lz = tx * Math.sin(a) + tz * Math.cos(a);
      tl.to(this.o.pose, { propX: lx, propZ: lz - 0.6, duration: 0.62, ease: "none" }, 1.34).to(this.o.pose, { propY: 1.15, duration: 0.3, ease: "power2.out" }, 1.34).to(this.o.pose, { propY: -0.22, duration: 0.32, ease: "power2.in" }, 1.64).to(this.o.pose, { propSpin: dir * -Math.PI * 2 - a, duration: 0.62, ease: "none" }, 1.34);
      tl.to(c, { cartY: -0.05, duration: 0.08 }, 1.94).to(c, { cartY: 0, duration: 0.4, ease: "elastic.out(1,0.4)" }, 2.02);
      this.to(tl, { ...reach(1, 0.72, 1.5, 0.2), ...reach(-1, -0.72, 1.5, 0.2), turn: 0, smile: 1, light: 1 }, 2.75, 0.3, "back.out(1.8)"); this.jump(tl, 2.75, 0.22);
      tl.to(c, { cart: 0, duration: 0.3, ease: "back.in(1.6)" }, 2.4); this.to(tl, { prop: 0 }, 2.4, 0.22, "power2.in");
      tl.set(this.o.pose, { propX: 0, propY: 0, propZ: 0, propSpin: 0 }, 3.5); this.to(tl, { ...this.free(), prop: 0 }, 3.5, 0.35); this.to(tl, { prop: 1 }, 3.8, 0.35, "back.out(2)");
    });
  }

  // ---------- movement ----------
  private box(s: { x: number; y: number; u: number }): Box { return { l: s.x - (W * s.u) / 2, r: s.x + (W * s.u) / 2, t: s.y - H * s.u, b: s.y }; }
  private clear(a: Spot, b: Spot) { for (let i = 0; i <= 10; i++) { const k = i / 10; if (hits(this.box({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, u: a.u + (b.u - a.u) * k }), this.solids, 2)) return false; } return true; }
  private walk(tl: gsap.core.Timeline, b: Spot, at: number | string, a: Spot) {
    const p = this.o.pose, dx = b.x - a.x, dist = Math.hypot(dx, b.y - a.y), d = Math.min(1.7, Math.max(0.4, dist / (b.u * 3.6))), steps = Math.max(1, Math.round(dist / (b.u * 0.8))), L = `w${tl.duration().toFixed(2)}`;
    tl.addLabel(L, at); const flat = Math.abs(dx) > Math.abs(b.y - a.y) * 0.5;
    if (flat) tl.to(p, { turn: Math.sign(dx) * 1.05, walk: 1, duration: 0.2, overwrite: "auto" }, L).to(p, { stride: `+=${steps * Math.PI}`, duration: d, ease: "none" }, L).to(p, { turn: 0, walk: 0, duration: 0.3, overwrite: "auto" }, `${L}+=${d - 0.12}`);
    else tl.to(p, { jump: 0.35, duration: d / 2, ease: "power2.out", yoyo: true, repeat: 1, overwrite: "auto" }, L);
    tl.to(this.o.place, { x: b.x, y: b.y, u: b.u, duration: d, ease: flat ? "sine.inOut" : "power2.inOut" }, L);
  }
  private goTo(s: Spot) {
    const pl = this.o.place, now: Spot = { x: pl.x, y: pl.y, u: pl.u }; this.spot = s; this.move?.kill(); this.o.pose.walk = 0; this.o.pose.jump = 0;
    const greet = () => { if (!this.greeted && !this.dead) this.greet(); };
    if (this.o.still) { Object.assign(pl, s, { o: 1 }); greet(); return; }
    const tl = gsap.timeline({ onComplete: greet }); this.move = tl;
    const edge = (q: Spot): Spot => ({ x: q.x < innerWidth / 2 ? -W * q.u : innerWidth + W * q.u, y: q.y, u: q.u });
    if (this.visible && this.clear(now, s)) { this.walk(tl, s, 0, now); return; }
    if (this.visible) { const e = edge(now); if (this.clear(now, e)) this.walk(tl, e, 0, now); else tl.to(pl, { o: 0, duration: 0.15 }); }
    const e = edge(s);
    if (this.clear(e, s)) { tl.set(pl, { ...e, o: 1 }); this.walk(tl, s, ">", e); }
    else tl.set(pl, { x: s.x, y: s.y, u: s.u * 0.4, o: 0 }).to(pl, { u: s.u, duration: 0.4, ease: "back.out(1.8)" }).to(pl, { o: 1, duration: 0.15 }, "<");
  }
  private leave() { this.move?.kill(); this.move = null; this.spot = null; this.o.pose.walk = 0; this.o.pose.jump = 0; gsap.to(this.o.pose, { turn: 0, duration: 0.2 }); gsap.to(this.o.place, { o: 0, duration: this.o.still ? 0 : 0.06, overwrite: true }); }

  private wantY() {
    if (this.zoneName !== "process" || this.o.phone || this.o.still) return innerHeight - 12;
    const st = [...this.o.site.querySelectorAll("[data-guide-step]")]; if (!st.length) return innerHeight - 12;
    const a = st[0].getBoundingClientRect(), b = st[st.length - 1].getBoundingClientRect(), mid = innerHeight / 2, from = a.top + a.height / 2, to = b.top + b.height / 2, k = Math.min(1, Math.max(0, (mid - from) / Math.max(1, to - from)));
    return innerHeight * 0.5 + (innerHeight * 0.5 - 14) * k; // walks down the page alongside the steps
  }
  private seek(force = false) {
    const y = this.wantY(), here = this.spot, common = { vw: document.documentElement.clientWidth, vh: innerHeight, targetY: y, from: here };
    if (this.zoneName === "process" && here && !this.o.phone && this.visible && !this.flying && !this.move?.isActive()) { // glide with the steps, legs moving
      const next = { ...here, y }; if (Math.abs(next.y - this.o.place.y) > 3 && this.clear({ ...this.o.place }, next)) { this.spot = next; gsap.to(this.o.place, { y, duration: 0.45, ease: "power2.out", overwrite: "auto" }); return; }
    }
    if (here && !force) return;
    const s = findSpot(this.solids, this.o.phone ? { ...common, w: W, h: H, sizes: PHONE, columns: [1, 0], pad: 4 } : { ...common, w: W, h: H, sizes: DESK });
    if (s && (!here || Math.hypot(s.x - here.x, s.y - here.y) > 60 || s.u !== here.u)) this.goTo(s); else if (!s && here) this.leave();
  }

  // ---------- every frame ----------
  private tick() {
    const now = performance.now(), { place, pose, look, root, phone, still } = this.o, scrolling = now - this.lastScroll < 160;
    // the hero has its own copy of the character, so the guide waits until that has scrolled away
    if (now - this.lastRead > 50) { const h = this.o.site.querySelector(".hero"); this.backstage = (!!h && h.getBoundingClientRect().bottom > innerHeight * 0.3) || [...this.o.site.querySelectorAll("[data-guide-off]")].some((n) => { const r = n.getBoundingClientRect(); return r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2; }); if (this.backstage && this.spot) this.leave(); }
    if (!this.entered) { root.style.opacity = "0"; root.style.visibility = "hidden"; return; }
    if (now - this.lastRead > (scrolling ? 22 : 350)) {
      this.lastRead = now; this.solids = readSolids(this.o.site);
      const target = this.spot && this.move?.isActive() ? this.spot : place;
      if (this.spot && (hits(this.box(place), this.solids, 1) || hits(this.box(target), this.solids, 1)) && this.visible) this.leave();
      if (this.backstage) { this.zone = null; } else if (!scrolling || (this.zoneName === "process" && this.spot)) this.seek();
      if (!this.backstage) this.findZone();
    }
    // eyes: a chosen element first, otherwise the cursor
    const from = { x: place.x, y: place.y - 1.55 * place.u }; let t: { x: number; y: number } | null = phone ? null : this.mouse;
    if (this.eyes?.isConnected) { const r = this.eyes.getBoundingClientRect(); t = { x: r.left + Math.min(r.width / 2, 320), y: r.top + r.height / 2 }; }
    look.current = t ? { x: Math.max(-1, Math.min(1, (t.x - from.x) / 320)), y: Math.max(-1, Math.min(1, (from.y - t.y) / 320)) } : { x: place.x > innerWidth / 2 ? -0.35 : 0.35, y: 0 };
    if (this.hiding) look.current = { x: 0, y: 0 }; // face forward so both hands cover the eyes
    pose.shut += ((this.hiding ? 1 : 0) - pose.shut) * (still ? 1 : 0.25);
    if (this.aim?.isConnected && now - this.lastAim > 120 && !still) { this.lastAim = now; if ((this.act?.time() ?? 0) > 0.5) gsap.to(pose, { ...this.pointing(this.aim), duration: 0.3, overwrite: "auto" }); }
    if (this.zoneName === "process" && !phone && !still && !this.move?.isActive()) { const v = Math.min(1, Math.abs(scrollY - this.lastY) / 14); pose.walk += (v - pose.walk) * 0.14; pose.stride += pose.walk * 0.2; if (!this.act) pose.turn += ((place.x > innerWidth / 2 ? -0.5 : 0.5) * Math.min(1, pose.walk * 2) - pose.turn) * 0.1; }
    this.lastY = scrollY;
    if (this.bubble && now > this.bubble.until) { this.bubble = null; this.o.onPanel(null); }
    if (!phone && !still && !this.idleDone && now - this.lastInput > 10_000 && !this.act && !this.move?.isActive()) this.idleDone = this.signature();
    root.style.opacity = String(place.o); root.style.visibility = place.o > 0.02 ? "visible" : "hidden"; if (this.visible !== this.shown) { this.shown = this.visible; this.o.onSeen(this.shown); }
    root.style.setProperty("--x", `${place.x}px`); root.style.setProperty("--y", `${place.y}px`); root.style.setProperty("--u", `${place.u}px`);
  }
  private findZone() {
    const y = innerHeight * 0.55; let found: Element | null = null;
    this.o.site.querySelectorAll("main section").forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) found = s; });
    const f = found as Element | null; if (!f || f === this.zone || !this.greeted || this.prio > P.section) return; // let a greeting or a stronger action finish first
    const name = f.getAttribute("data-guide") ?? "", same = name === "process" && this.zoneName === "process"; if (same) { this.zone = f; return; }
    if (this.phoneSkip(name)) { this.zone = f; this.zoneName = name; return; }
    this.enterZone(f, name);
  }
  /** Phones get fewer reactions: only the important sections. */
  private phoneSkip(name: string) { return this.o.phone && !["services", "work", "contact", "form"].includes(name); }

  // ---------- page events ----------
  private listen() {
    const on = <K extends keyof WindowEventMap>(k: K | string, f: (e: Event) => void, opt?: AddEventListenerOptions) => { window.addEventListener(k, f, opt); this.off.push(() => window.removeEventListener(k, f, opt)); };
    const wake = () => { this.lastInput = performance.now(); this.idleDone = false; this.fx.clear(); };
    on("scroll", () => { this.lastScroll = performance.now(); wake(); }, { passive: true }); on("keydown", wake); on("resize", () => { this.leave(); this.lastRead = 0; });
    on("pointermove", (e) => { const p = e as PointerEvent; if (p.pointerType === "touch") return; wake(); this.mouse = { x: p.clientX, y: p.clientY }; }, { passive: true });
    if (!this.o.phone) on("pointerover", (e) => {
      const el = (e.target as Element).closest?.("a,button"); clearTimeout(this.hoverT);
      if (!el || el.closest("[data-guide-root]")) { if (this.prio === P.hover) this.hoverT = window.setTimeout(() => this.prio === P.hover && this.rest(), 350); return; }
      this.hoverT = window.setTimeout(() => { if (this.aim !== el && this.visible) this.pointAt(el, P.hover, 4); }, 110);
    });
    on("focusin", (e) => { const t = e.target as HTMLInputElement; if (!t.closest?.("main form") || !t.name || t.type === "submit") return; wake(); this.field = t.name; if (this.prio <= P.form && !this.approving) this.watch(); });
    on("focusout", (e) => { if (!(e.target as Element).closest?.("main form")) return; const f = this.field; setTimeout(() => { if (!this.dead && this.field === f && !document.activeElement?.closest("main form")) { this.field = null; if (this.prio === P.form && !this.approving) { this.prio = 0; this.rest(); } } }, 60); });
    on("abh:form", (e) => { const d = (e as CustomEvent<{ type: string; field?: string }>).detail; wake(); this.onForm(d.type, d.field); });
  }
}
