import gsap from "gsap";
import { AUDIENCES } from "@/data/audiences";
import { getCharacter, type CharacterConfig } from "@/components/characters/config";
import { restOf, settle, wave } from "@/components/characters/motion";
import type { Look, Pose } from "@/components/characters/rig";
import { STRIDE } from "@/components/people/gait";
import { INTROS, REPLIES } from "@/data/chat";

/**
 * The people on the plain ground: where they walk and who meets whom. A few are here at a time; now and then one leaves and somebody else comes. No drawing happens here.
 * The camera has no perspective, so a body with its name always covers a box of the same size on screen. Two people keep out of each
 * other's way when their feet are far enough apart sideways or `bz` apart in depth, and that is the only rule every walk has to respect.
 */
export type Field = { w: number; h: number; u: number; x: number; z0: number; z1: number; talk: number; body: number; bz: number; names: number[]; /** The room each person asks for sideways: the body, or a part of a long name. */ wide: number[]; talks: number; label: number; tall: number; home: number; rows: number; /** How many people are on the ground at the same time. */ show: number };
export const PITCH = 0.36, SIN = Math.sin(PITCH), COS = Math.cos(PITCH), TALL = 2.36, TOP = 62;
/** How much of the ground everybody may cover; with more, nobody finds a way through. `DEEP`: how much of a person's height must stay free in front of them. `NAME`: how much of a long name counts as width; the rest may pass behind somebody for a moment. */
const FILL = 0.24, SLIM = 0.3, FLAT = 0.27, /* phones held sideways: only four people, so they may be larger */ LOW = 0.42, DEEP = 0.4, NAME = 0.6;
/** Turns the size of the window into world units. `u` is pixels per unit, and the ground runs from z0 (far) to z1 (near), above the sentence at the bottom. */
export function fieldOf(w: number, h: number): Field {
  const flat = h < 560, slim = w < 640, n = AUDIENCES.length, show = slim || flat ? 4 : w < 1100 ? 8 : 10, label = slim || flat ? 22 : 28, mid = h / 2, low = h - (flat ? 84 : slim ? 136 : 160) - label, names = AUDIENCES.map((a) => Math.round(a.label.length * (slim || flat ? 5.7 : 7.3) + (slim || flat ? 12 : 22))), mean = names.reduce((a, b) => a + b, 0) / n, room = (u: number) => names.map((v) => Math.max(0.94 * u, v * NAME)), sum = (a: number[]) => a.reduce((p, q) => p + q, 0);
  let u = Math.min((h * (slim ? 0.21 : h < 460 ? 0.33 : 0.25)) / (TALL * COS), w / 3.5); while (u > 20 && (((sum(room(u)) * show) / n) * (TALL * COS * u * DEEP + label)) / (w * (low + label - TOP)) > (slim ? SLIM : flat ? (h < 460 ? LOW : FLAT) : FILL)) u -= 0.5;
  const tall = TALL * COS * u, z0 = (Math.min(TOP + tall, low - 10) - mid) / (SIN * u), z1 = (low - mid) / (SIN * u), bz = (tall * DEEP + label) / (SIN * u), x = w / 2 / u - (mean / 2 + 8) / u;
  return { w, h, u, x, z0, z1, show, talk: Math.min(z1, z0 + 64 / (SIN * u)), body: 0.94 * u, bz, names, wide: room(u), talks: slim || flat ? 1 : 2, label, tall, home: (z0 + z1) / 2, rows: Math.max(2, Math.min(Math.ceil(show / 2.2), Math.floor((z1 - z0) / (bz * 1.03)) + 1)) };
}

/** The camera of the opening line-up: four people side by side, large, with their feet at `feet` pixels from the top. */
export const FOUR = [0, 1, 2, 3] as const, GAP = 0.88;
export function lineUp(w: number, h: number) { const u = Math.min((h * 0.38) / 2.15, w / 3.95); return { u, feet: Math.min(h * 0.49 + u * 1.12, h - 118) }; }

type P = { x: number; z: number };
/** Below 1 the boxes of two people would touch on screen. A body is narrower at the head and the feet, so corner to corner they may stand a little closer. `i` and `j` say who they are, for the width of their names. */
export const apart = (a: P, b: P, i: number, j: number, f: Field) => (Math.abs(((a.x - b.x) * f.u * 2) / (f.wide[i] + f.wide[j])) ** 3.5 + Math.abs((a.z - b.z) / f.bz) ** 3.5) ** (1 / 3.5);
/** A soft curve from start to goal, measured so that the walk has an even speed. */
class Path {
  private cut: number[] = [0]; len = 0;
  constructor(public a: P, public c: P, public d: P, public b: P) { let o = a; for (let i = 1; i <= 32; i++) { const p = this.raw(i / 32); this.len += Math.hypot(p.x - o.x, p.z - o.z); this.cut.push(this.len); o = p; } }
  private raw(t: number): P { const s = 1 - t, i = s * s * s, j = 3 * s * s * t, k = 3 * s * t * t, l = t * t * t; return { x: i * this.a.x + j * this.c.x + k * this.d.x + l * this.b.x, z: i * this.a.z + j * this.c.z + k * this.d.z + l * this.b.z }; }
  private time(d: number) { if (d >= this.len) return 1; let i = 1; while (this.cut[i] < d) i++; return (i - 1 + (d - this.cut[i - 1]) / (this.cut[i] - this.cut[i - 1] || 1)) / 32; }
  at(d: number) { return this.raw(this.time(Math.max(0, d))); }
  dir(d: number) { const t = this.time(Math.max(0, d)), p = this.raw(Math.max(0, t - 0.02)), q = this.raw(Math.min(1, t + 0.02)); return Math.atan2(q.x - p.x, q.z - p.z); }
}
type Mode = "off" | "line" | "stand" | "walk" | "chat" | "held" | "ask" | "chosen";
export type Walker = { i: number; c: CharacterConfig; pose: Pose; look: { current: Look }; x: number; z: number; yaw: number; face: number; mode: Mode; path: Path | null; gone: number; v: number; speed: number; until: number; then: (() => void) | null; stuck: number; show: number; seen: number; ready: boolean; gaze: number; act: gsap.core.Animation | null; rest: number; idle: number; check: number; been: number[]; last: number; met: number; away: number; usual: number; grow: number; dim: number; /** Was boxed in: may pass closely by the others until the next stop. */ slip: boolean };
export type Talk = { a: Walker; b: Walker; there: number; todo: { t: number; f: () => void }[]; t: number; since: number; /** Who is speaking, and the line. */ say: { w: Walker; text: string } | null };
const near = (a: number, b: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const STEP = 0.25, AHEAD = 4, SAFE = 1.03, TURN = 4.6, SLIP = 1.8, PATIENCE = 1.4;

export class Roam {
  walkers: Walker[]; talks: Talk[] = []; f: Field; t = 0; held = -1; chosen = -1;
  /** The one who has stepped forward: "Is that you?" `kept`: the visitor is about to answer. */ ask: { w: Walker; there: boolean; until: number } | null = null; kept = false;
  /** Somebody who should come next but has not been drawn yet. */ wants = -1; cast: number[];
  private askAt = 9e9; private late = 0; private asked: number[] = []; private swapAt = 9e9;
  private talkAt = 3; private thoughts = 0;
  constructor(f: Field, private rnd: () => number = Math.random) {
    this.f = f; this.walkers = AUDIENCES.map((a, i) => { const c = getCharacter(a.id); return { i, c, pose: restOf(c), look: { current: { x: 0, y: 0 } }, x: 99, z: 0, yaw: 0, face: 0, mode: "off", path: null, gone: 0, v: 0, speed: 1.36 + ((i * 7) % 10) * 0.035, until: 0, then: null, stuck: 0, show: 0, seen: -1, ready: false, gaze: 0, act: null, rest: 0.25 + ((i * 3) % 8) * 0.09, idle: 0, check: 0, been: Array(9).fill(-60), last: -1, met: 0, away: 0, usual: 1.36 + ((i * 7) % 10) * 0.035, grow: 1, dim: 1, slip: false }; });
    const rest = this.walkers.map((w) => w.i).filter((i) => !FOUR.includes(i as 0)); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } this.cast = [...FOUR, ...rest]; // the first ones of this list begin
  }
  destroy() { for (const w of this.walkers) { w.act?.kill(); gsap.killTweensOf(w.pose); } }
  on() { return this.walkers.filter((w) => w.mode !== "off"); }
  private gap(a: P, b: P, i: number, j: number) { return apart(a, b, i, j, this.f) * (this.walkers[i].slip || this.walkers[j].slip ? SLIP : 1); }
  /** Who the visitor is looking at. */
  active() { return this.held; }
  /** How far from the middle somebody can stand with their whole name on screen. */
  private edge(i: number) { return (this.f.w / 2 - Math.max(this.f.names[i], this.f.body) / 2 - 8) / this.f.u; }
  // ---------- finding a way ----------
  /** The moment it takes to turn before the first step. */
  private lead(w: Walker, p: Path) { return w.v > 0.1 ? 0 : 0.2 + Math.abs(near(w.yaw, p.dir(0.12))) / TURN; }
  /** True when a walk stays clear of everyone at every moment of the next seconds, wherever they will be by then. */
  private clear(w: Walker, p: Path, gone = 0, secs = AHEAD, skip?: Walker) {
    const wait = this.lead(w, p), T = Math.min(secs, wait + (p.len - gone) / w.speed + 1.5), all: { o: Walker; wait: number; g: number }[] = [];
    for (const o of this.walkers) if (o !== w && o !== skip && o.mode !== "off") all.push({ o, wait: o.mode === "walk" && o.path ? this.lead(o, o.path) : -1, g: this.gap(w, o, w.i, o.i) });
    for (let s = STEP; s <= T; s += STEP) {
      const q = p.at(gone + Math.max(0, s - wait) * w.speed);
      for (const a of all) { const g = this.gap(q, a.wait < 0 ? a.o : a.o.path!.at(a.o.gone + Math.max(0, s - a.wait) * a.o.speed), w.i, a.o.i); if (g < SAFE && g < a.g - 0.004) return false; a.g = Math.max(a.g, Math.min(SAFE, g)); } // people who start close to each other may only move apart
    }
    return true;
  }
  /** A way to the goal: straight when possible, otherwise in a wider and wider curve around the others. */
  private way(w: Walker, goal: P, tries = 5, skip?: Walker, ahead = AHEAD) {
    const { z0, z1 } = this.f, x = Math.max(this.edge(w.i), Math.abs(goal.x)), dx = goal.x - w.x, dz = goal.z - w.z, L = Math.hypot(dx, dz), go = w.mode === "walk" && w.v > 0.2, inside = (p: P): P => ({ x: Math.max(-x, Math.min(x, p.x)), z: Math.max(z0, Math.min(z1, p.z)) });
    for (let k = 0; k < tries; k++) {
      const wide = Math.min(1, L / 5) * (k ? 0.35 + k / tries : 0.12), r = () => (this.rnd() * 2 - 1) * wide, c = go ? { x: w.x + Math.sin(w.yaw) * Math.min(2, L / 3), z: w.z + Math.cos(w.yaw) * Math.min(2, L / 3) } : { x: w.x + dx / 3 + r() * 3, z: w.z + dz / 3 + r() * this.f.bz * 1.6 }, d = { x: goal.x - dx / 3 + r() * 3, z: goal.z - dz / 3 + r() * this.f.bz * 1.6 };
      const p = new Path({ x: w.x, z: w.z }, inside(c), inside(d), goal); if (this.clear(w, p, 0, ahead, skip)) return p;
    }
    return null;
  }
  /** Free room around a spot, counted from where everyone is going to stand. */
  private room(p: P, w?: Walker) { let d = 9; for (const o of this.walkers) if (o !== w && o.mode !== "off") d = Math.min(d, apart(o.path ? o.path.b : o, p, o.i, w ? w.i : o.i, this.f)); return d; }
  /** How far apart two spots are, as a share of the screen. */
  private share(a: P, b: P) { return Math.hypot(((a.x - b.x) * this.f.u) / this.f.w, ((a.z - b.z) * SIN * this.f.u) / this.f.h); }
  /** The nine parts of the ground: far, middle, near by left, centre, right. */
  zone(p: P) { const { x, z0, z1 } = this.f, n = (v: number) => Math.max(0, Math.min(2, Math.floor(v * 3))); return n((p.z - z0) / (z1 - z0)) * 3 + n((p.x + x) / (2 * x)); }
  private go(w: Walker, p: Path, then: (() => void) | null = null) { if (w.mode !== "walk") { w.act?.kill(); w.act = settle(w.pose, w.c); } w.mode = "walk"; w.path = p; w.gone = 0; w.then = then; w.stuck = 0; w.check = this.t + 0.4; }
  private stand(w: Walker, s: number) { w.slip = false; w.speed = w.usual; w.mode = "stand"; w.path = null; w.then = null; w.until = this.t + s; w.face = (this.rnd() - 0.5) * 0.44; w.gaze = this.t; w.idle = w.until; }
  /** Picks a spot at least a third of the screen away, best where this person has not been for a while, and walks there. */
  private wander(w: Walker) {
    if (this.thoughts >= 2) return false; this.thoughts++; if (this.t - w.idle > PATIENCE) w.slip = true; // never more than two decisions in one frame
    const { z0, z1 } = this.f, x = this.edge(w.i), idle = this.t - w.idle, far = idle < 0.3 ? 1 / 3 : idle < 0.7 ? 1 / 5 : 0.06, ahead = idle < 0.3 ? AHEAD : idle < 0.7 ? 3 : 1.6, spots: { g: P; s: number }[] = []; // only somebody who is boxed in settles for a shorter walk
    for (let k = 0; k < 26; k++) { const g = { x: (this.rnd() * 2 - 1) * x, z: z0 + this.rnd() * (z1 - z0) }; if (this.share(g, w) < far ) continue; const room = this.room(g, w); if (room < SAFE) continue; spots.push({ g, s: Math.min(2.6, room) * 1.1 + Math.min(1, (this.t - w.been[this.zone(g)]) / 45) * 1.1 + (w.away * (g.x - w.x) > 0 ? 2 : 0) + this.rnd() * 0.8 }); }
    spots.sort((a, b) => b.s - a.s); for (const { g } of spots.slice(0, 9)) { const p = this.way(w, g, 5, undefined, ahead); if (p) { w.away = 0; this.go(w, p); return true; } }
    if (idle > 0.6) for (const o of this.walkers) if (o !== w && o.mode === "stand" && this.gap(o, w, o.i, w.i) < 1.7) o.until = Math.min(o.until, this.t); // boxed in: whoever stands next to them moves on first
    return false;
  }

  // ---------- coming and going ----------
  /** The first four stand side by side, exactly where the opening line has drawn them. */
  line(ids: readonly number[], gap: number) { ids.forEach((i, k) => { const w = this.walkers[i]; w.mode = "line"; w.x = (k - (ids.length - 1) / 2) * gap; w.z = this.f.home; w.yaw = w.face = 0; w.show = 1; w.seen = this.t; }); }
  /** They wake up: a blink, a stretch, and a look at the person beside them. */
  wake() { this.walkers.filter((w) => w.mode === "line").forEach((w, k) => { const p = w.pose; w.until = k % 2 ? -1 : 1; w.act = gsap.timeline({ delay: k * 0.05 }).to(p, { shut: 1, duration: 0.09, yoyo: true, repeat: 1 }, 0).to(p, { squash: 0.045, duration: 0.2, ease: "sine.inOut" }, 0.02).to(p, { squash: -0.04, smile: 0.9, duration: 0.3, ease: "sine.inOut" }, 0.22).to(p, { squash: 0, duration: 0.34, ease: "sine.inOut" }, 0.52).to(p, { shut: 1, duration: 0.08, yoyo: true, repeat: 1 }, 0.6); }); }
  /** Places for everybody at once: rows from far to near, every row filled evenly by the real width of the names in it. */
  private spots(ids: number[]) {
    const { f } = this, R = f.rows, n = ids.length, wide = (i: number) => f.wide[i], rows: number[][] = Array.from({ length: R }, () => []), sum = Array(R).fill(0), mid = (R - 1) / 2, out = new Map<number, P>(), four = ids.filter((i) => FOUR.includes(i as 0));
    const add = (i: number, k: number) => { rows[k].push(i); sum[k] += wide(i); };
    four.forEach((i, k) => add(i, Math.max(0, Math.min(R - 1, Math.floor(mid) + (R % 2 ? (k === 1 ? -1 : k === 2 ? 1 : 0) : k === 0 || k === 3 ? 0 : 1))))); // the first four stay near the middle, where they already stand
    ids.filter((i) => !four.includes(i)).sort((a, b) => wide(b) - wide(a)).forEach((i) => { let k = 0; for (let q = 1; q < R; q++) if (sum[q] < sum[k]) k = q; add(i, k); });
    rows.forEach((row, k) => {
      const mine = row.filter((i) => four.includes(i)).sort((a, b) => a - b), rest = row.filter((i) => !four.includes(i)).sort(() => this.rnd() - 0.5), half = Math.ceil(rest.length / 2), line = [...rest.slice(0, half), ...mine, ...rest.slice(half)], free = Math.max(0, f.w - 16 - sum[k]), gap = free / (line.length + 1), swing = Math.min(0.35 * gap, 30); let at = -f.w / 2 + 8;
      const z = R > 1 ? f.z0 + ((f.z1 - f.z0) * k) / (R - 1) : f.home; for (const i of line) { at += gap; out.set(i, { x: (at + wide(i) / 2 + (this.rnd() - 0.5) * 2 * swing) / f.u, z: Math.max(f.z0, Math.min(f.z1, z + (this.rnd() - 0.5) * 0.1 * f.bz)) }); at += wide(i); }
    });
    return n ? out : new Map<number, P>();
  }
  /** Everybody lands on the ground in the same moment. Whoever stands in the opening line walks from there to a place of their own. */
  gather() {
    const all = this.cast.slice(0, this.f.show).map((i) => this.walkers[i]).filter((w) => w.ready), to = this.spots(all.map((w) => w.i)); this.talkAt = this.t + 3; this.askAt = this.t + 5; this.swapAt = this.t + 11;
    for (const w of all) {
      const b = to.get(w.i)!; w.act?.kill();
      if (w.mode === "line") { w.act = settle(w.pose, w.c); w.face = 0; const at = (v: number) => ({ x: w.x + (b.x - w.x) * v, z: w.z + (b.z - w.z) * v }); w.slip = true; w.speed = 1.75; this.go(w, new Path({ x: w.x, z: w.z }, at(1 / 3), at(2 / 3), b)); w.check = this.t + 1.5; continue; }
      const p = w.pose; Object.assign(w, { x: b.x, z: b.z, v: 0, show: 0 }); w.seen = this.t; this.stand(w, 0.7 + this.rnd() * 1.6); w.yaw = w.face; p.jump = 0.34; w.act = gsap.timeline().to(p, { jump: 0, duration: 0.3, ease: "sine.in" }).to(p, { squash: 0.07, smile: 0.8, duration: 0.1, ease: "sine.out" }).to(p, { squash: 0, duration: 0.26, ease: "sine.inOut" });
    }
  }

  // ---------- one steps forward ----------
  private free(w: Walker) { return (w.mode === "stand" || w.mode === "walk") && !w.then && !this.busy(w) && w.i !== this.held && Math.abs(w.x) <= this.edge(w.i) + 0.01; }
  /** Every five seconds somebody else walks to the front and asks. */
  private forward() {
    const { f } = this, all = this.on().filter((w) => this.free(w) && this.asked.at(-1) !== w.i).sort((a, b) => this.asked.lastIndexOf(a.i) - this.asked.lastIndexOf(b.i) || Math.hypot(a.x, a.z - f.z1) - Math.hypot(b.x, b.z - f.z1));
    for (const w of all.slice(0, 4)) for (const k of [0, -0.24, 0.24]) {
      const e = this.edge(w.i), g = { x: Math.max(-e, Math.min(e, (k * f.w) / f.u)), z: f.z1 }; const slip = w.slip; if (this.late > (f.show < 6 ? 1 : 3)) w.slip = true; if (this.room(g, w) < (w.slip ? 0.7 : SAFE)) { w.slip = slip; continue; } const p = this.way(w, g, 4); if (!p) { w.slip = slip; continue; }
      const ask = { w, there: false, until: this.t + 9 }; this.ask = ask; this.asked.push(w.i); w.speed = Math.max(w.usual, 1.6); this.go(w, p, () => { w.mode = "ask"; w.slip = false; w.path = null; w.speed = w.usual; w.face = 0; ask.there = true; ask.until = this.t + 3.4; w.act?.kill(); w.act = wave(w.pose, w.c); }); return true;
    }
    return false;
  }
  private asking() {
    const k = this.ask; if (!k) { if (this.t > this.askAt) { if (this.forward()) { this.late = 0; this.askAt = this.t + 5; } else { this.late++; this.askAt = this.t + 0.4; } } return; } if (k.w.mode === "held") { if (this.kept || this.held === k.w.i) return; }
    if (k.there ? k.w.mode !== "ask" : k.w.mode !== "walk" || !k.w.then) { this.ask = null; return; } if (this.kept || this.t < k.until) return;
    this.ask = null; k.w.act?.kill(); k.w.act = settle(k.w.pose, k.w.c); this.stand(k.w, 0); this.askAt = Math.max(this.askAt, this.t + 0.2);
  }
  // ---------- somebody leaves, somebody else comes ----------
  private swap() {
    const { f } = this, on = this.on(); if (this.t < this.swapAt) return; if (on.length > f.show) { const w = on.find((o) => this.free(o)); if (w) this.exit(w); this.swapAt = this.t + 0.5; return; }
    if (this.wants < 0) { const off = this.walkers.filter((w) => w.mode === "off").sort((a, b) => a.seen - b.seen || this.cast.indexOf(a.i) - this.cast.indexOf(b.i)); if (!off.length) { this.swapAt = this.t + 9; return; } this.wants = off[0].i; } // whoever has been away longest
    if (!this.walkers[this.wants].ready) return; if (on.length >= f.show) { const w = on.filter((o) => this.free(o) && o.mode === "stand").sort((a, b) => a.seen - b.seen)[0]; if (w) this.exit(w); this.swapAt = this.t + (w ? 1 : 0.4); return; }
    if (this.enter(this.walkers[this.wants])) { this.wants = -1; this.swapAt = this.t + (on.length + 1 < f.show ? 1 : f.show < 6 ? 13 : 9); } else this.swapAt = this.t + 0.3;
  }
  private out(w: Walker, s: number) { return s * (this.f.w / 2 + Math.max(this.f.names[w.i], this.f.body) / 2 + 12) / this.f.u; }
  private exit(w: Walker) { const s = w.x < 0 ? -1 : 1; for (const k of [s, -s]) { const p = this.way(w, { x: this.out(w, k), z: w.z }, 4); if (!p) continue; this.go(w, p, () => { w.mode = "off"; w.path = null; w.x = 99; w.v = 0; w.slip = false; w.seen = this.t; w.act?.kill(); }); return; } }
  private enter(w: Walker) {
    const { z0, z1 } = this.f; Object.assign(w.pose, restOf(w.c)); w.slip = false; w.v = 0;
    for (let k = 0; k < 5; k++) { const s = this.rnd() < 0.5 ? -1 : 1, a = { x: this.out(w, s), z: z0 + this.rnd() * (z1 - z0) }, g = { x: (this.rnd() * 0.9 - 0.2) * s * this.edge(w.i), z: z0 + this.rnd() * (z1 - z0) }; if (this.room(a) < SAFE || this.room(g) < SAFE) continue; Object.assign(w, { x: a.x, z: a.z, yaw: -s * 1.57, mode: "stand", show: 1 }); const p = this.way(w, g, 4); if (p) { w.seen = this.t; this.go(w, p); return true; } w.mode = "off"; w.x = 99; }
    return false;
  }

  // ---------- talking ----------
  private busy(w: Walker) { return this.talks.some((k) => k.a === w || k.b === w); }
  /** Two free people, picked at random, walk to a point between them. Nobody meets the same person twice in a row. */
  private meet() {
    const { f } = this; if (this.on().length < 4) return false; const free = this.on().filter((w) => (w.mode === "stand" || w.mode === "walk") && !this.busy(w) && w.i !== this.held && this.free(w)), pairs: { p: Walker; q: Walker; s: number }[] = [];
    for (const p of free) for (const q of free) if (p.i < q.i && p.last !== q.i && q.last !== p.i && Math.hypot(p.x - q.x, p.z - q.z) < 13) pairs.push({ p, q, s: this.rnd() * 2 + (p.met + q.met) * 0.3 }); // whoever has talked least comes first a little more often
    pairs.sort((a, b) => a.s - b.s);
    for (const { p, q } of pairs.slice(0, 7)) {
      const [a, b] = p.x < q.x ? [p, q] : [q, p], gap = Math.max(f.body + 0.4 * f.u, ((Math.max(f.names[a.i], f.body) + Math.max(f.names[b.i], f.body)) / 2) * SAFE + 6) / f.u, x = Math.max(-this.edge(a.i) + gap / 2, Math.min(this.edge(b.i) - gap / 2, (a.x + b.x) / 2 + (this.rnd() - 0.5) * 2)), z = Math.max(f.talk, Math.min(f.show < 6 ? f.home : f.z1, (a.z + b.z) / 2 + (this.rnd() - 0.5) * 4)), ga = { x: x - gap / 2, z }, gb = { x: x + gap / 2, z };
      if (this.walkers.some((o) => o !== a && o !== b && o.mode !== "off" && [[ga, a], [gb, b]].some(([g, w]) => this.gap(o.path ? o.path.b : o, g, o.i, (w as Walker).i) < SAFE))) continue;
      const pa = this.way(a, ga, 5, b); if (!pa) continue; const was = { mode: a.mode, path: a.path, gone: a.gone }; Object.assign(a, { mode: "walk", path: pa, gone: 0 }); const pb = this.way(b, gb, 5); Object.assign(a, was); if (!pb) continue; // the second one plans around the first
      const talk: Talk = { a, b, there: 0, todo: [], t: 0, since: this.t, say: null }; this.talks.push(talk);
      for (const [w, path, o] of [[a, pa, 1], [b, pb, -1]] as const) this.go(w, path, () => { w.mode = "chat"; w.slip = false; w.path = null; w.face = o * 1.08; talk.since = this.t; if (++talk.there === 2) this.converse(talk); }); return true;
    }
    return false;
  }
  private converse(k: Talk) {
    const { a, b } = k; a.last = b.i; b.last = a.i; a.met++; b.met++; const hello = (w: Walker) => { w.act?.kill(); w.act = wave(w.pose, w.c); }, calm = (w: Walker) => { w.act?.kill(); w.act = settle(w.pose, w.c); };
    let t = 0.25; const at = (d: number, f: () => void) => k.todo.push({ t: t + d, f }); at(0, () => hello(a)); at(0.25, () => hello(b)); at(1.75, () => { calm(a); calm(b); }); t += 2;
    const say = (w: Walker, o: Walker, text: string, secs = 2.7) => {
      at(0, () => { k.say = { w, text }; w.look.current.say = text; const p = w.pose, R = restOf(w.c); w.act?.kill(); o.act?.kill(); const tl = gsap.timeline().to(p, { talk: 1, smile: 0.7, duration: 0.15 }, 0).to(p, { talk: 0, duration: 0.2 }, secs - 0.5);
        [0.1, 0.85, 1.6].forEach((d) => tl.to(p, { armRx: R.armRx - 0.42, elbRx: R.elbRx - 0.75, armRz: R.armRz - 0.3, headX: -0.05, duration: 0.32, ease: "sine.out" }, d).to(p, { armRx: R.armRx, elbRx: R.elbRx, armRz: R.armRz, headX: 0.02, duration: 0.36, ease: "sine.inOut" }, d + 0.34)); w.act = tl;
        o.act = gsap.timeline().to(o.pose, { smile: 0.6, brow: 0.5, headZ: 0.08, duration: 0.4, ease: "sine.inOut" }, 0).to(o.pose, { headZ: -0.05, brow: 0.1, duration: 0.6, ease: "sine.inOut" }, 1.5).to(o.pose, { headX: 0.2, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 3 }, 0.8).to(o.pose, { headX: 0.17, duration: 0.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, 2); });
      t += secs + 0.25;
    };
    const line = (w: Walker) => INTROS[AUDIENCES[w.i].id]; say(a, b, line(a)); say(b, a, line(b)); say(this.rnd() < 0.5 ? a : b, a, REPLIES[Math.floor(this.rnd() * REPLIES.length)]);
    at(0, () => { k.say = null; hello(a); }); at(0.15, () => hello(b)); at(1.6, () => this.part(k));
  }
  /** Ends a conversation; the two walk away in different directions. */
  private part(k: Talk) { if (!this.talks.includes(k)) return; this.talks = this.talks.filter((o) => o !== k); this.talkAt = Math.max(this.talkAt, this.t + (this.f.show < 6 ? 15 : 4) + this.rnd() * 4); for (const w of [k.a, k.b]) if (w.mode === "chat" || w.mode === "walk") { w.act?.kill(); w.act = settle(w.pose, w.c); this.stand(w, 0); w.face = w === k.a ? -0.5 : 0.5; w.away = w === k.a ? -1 : 1; } }

  // ---------- what the visitor does ----------
  /** The pointer or the keyboard is on someone: they stop, turn, smile and wave. */
  hold(i: number) {
    if (i === this.held || this.chosen >= 0) return; const old = this.walkers[this.held]; this.held = i;
    if (old?.mode === "held") { old.act?.kill(); old.act = settle(old.pose, old.c); const { path, then } = old; if (path) { old.mode = "walk"; old.path = path; old.then = then; } else this.stand(old, 0.8); }
    const w = this.walkers[i]; if (!w || w.mode === "off") return; const k = this.talks.find((o) => o.a === w || o.b === w); if (k) this.part(k); if (w.mode !== "walk") w.path = null; w.mode = "held"; w.act?.kill(); w.act = wave(w.pose, w.c);
  }
  choose(i: number) { this.chosen = i; this.held = -1; this.ask = null; for (const k of [...this.talks]) this.part(k); const w = this.walkers[i]; w.mode = "chosen"; w.path = null; w.face = 0; w.act?.kill(); }
  /** Everyone starts again, for "Change character". */
  reset() { this.chosen = this.held = this.wants = -1; this.talks = []; this.ask = null; this.kept = false; for (const w of this.walkers) { w.act?.kill(); gsap.killTweensOf(w.pose); Object.assign(w.pose, restOf(w.c)); w.mode = "off"; w.path = null; w.x = 99; w.v = 0; w.show = 0; w.grow = w.dim = 1; w.slip = false; w.last = -1; w.away = 0; w.been.fill(-60); } this.gather(); }
  /** The ground has a new size: everyone keeps their part of it and walks on. After turning a phone, everyone gets a new place. */
  resize(f: Field) {
    const o = this.f; this.f = f; this.ask = null; if (this.chosen >= 0) return; for (const w of this.on().slice(f.show)) { w.act?.kill(); w.mode = "off"; w.path = null; w.then = null; w.x = 99; w.seen = this.t; } this.swapAt = Math.min(this.swapAt, this.t + 2); for (const k of [...this.talks]) this.part(k); const turned = Math.abs(f.w / o.w - 1) > 0.12 || Math.abs(f.h / o.h - 1) > 0.18, to = turned ? this.spots(this.on().map((w) => w.i)) : null;
    for (const w of this.on()) { const e = this.edge(w.i), b = to?.get(w.i) ?? { x: Math.max(-e, Math.min(e, (w.x / o.x) * f.x)), z: f.z0 + Math.max(0, Math.min(1, (w.z - o.z0) / (o.z1 - o.z0))) * (f.z1 - f.z0) }; w.x = b.x; w.z = b.z; w.path = null; w.then = null; if (w.mode !== "held") { w.act?.kill(); w.act = settle(w.pose, w.c); this.stand(w, 0.2 + this.rnd() * 1.5); } }
  }

  // ---------- every frame ----------
  update(dt: number) {
    this.t += dt; this.thoughts = 0; const t = this.t;
    if (this.chosen < 0) {
      if (t > this.talkAt) { this.talkAt = t + 0.5; if (this.talks.length < this.f.talks && this.meet()) this.talkAt = t + 3 + this.rnd() * 3; }
      this.asking(); this.swap();
      for (const k of [...this.talks]) if (k.there === 2) { k.t += dt; while (k.todo.length && k.todo[0].t <= k.t) k.todo.shift()!.f(); } else if (t - k.since > (k.there ? 6 : 20)) this.part(k);
    }
    for (const w of this.walkers) if (w.mode !== "off") this.step(w, dt);
  }
  /** Looks ahead a few times a second. If somebody will be in the way, the walk bends around them early; after two seconds without a step there is a new spot. */
  private mind(w: Walker) {
    w.check = this.t + 0.35 + this.rnd() * 0.15; const p = w.path; if (!p || (w.stuck < 0.3 && this.clear(w, p, w.gone, 3.2)) || this.thoughts >= 2) return; this.thoughts++;
    if (w.stuck > PATIENCE) w.slip = true; const then = w.then, stuck = w.stuck, way = this.way(w, p.b, 7, undefined, stuck > 0.9 ? 2 : AHEAD); if (way) { this.go(w, way, then); w.stuck = Math.min(stuck, 1.7); return; }
    if (stuck < 2 && then) return; if (then) { const k = this.talks.find((o) => o.a === w || o.b === w); if (k) this.part(k); else this.stand(w, 0); return; } if (stuck > 0.6) { this.thoughts--; w.idle = this.t - stuck; if (!this.wander(w) && stuck > 2) this.stand(w, 0); }
  }
  private step(w: Walker, dt: number) {
    const t = this.t, act = this.active(), soft = 1 - Math.exp(-dt * 9); w.show = Math.min(1, w.show + dt * 3); w.grow += ((w.i === this.held || w.mode === "ask" ? 1.09 : 1) - w.grow) * soft; w.dim += ((act >= 0 && act !== w.i ? 0.5 : 1) - w.dim) * soft * 0.6; if (w.mode === "stand" && t > w.until && this.chosen < 0) { if (!this.wander(w)) w.until = t + 0.08 + this.rnd() * 0.08; }
    let want = 0, turnTo = w.face;
    if (w.mode === "walk" && w.path) {
      if (t > w.check) this.mind(w); const p = w.path ?? new Path(w, w, w, w), left = p.len - w.gone; turnTo = p.dir(w.gone + 0.12); const off = Math.abs(near(w.yaw, turnTo)); want = w.speed * Math.max(0, Math.min(1, 1.45 - off * 1.4)) * Math.min(1, 0.18 + left / 0.55);
      const q = p.at(w.gone + Math.max(0.05, w.v * 0.35)); if (this.walkers.some((o) => { if (o === w || o.mode === "off") return false; const g = this.gap(q, o, w.i, o.i); return g < 1.01 && g < this.gap(w, o, w.i, o.i) - 1e-6; })) want = 0; // slow down instead of bumping into someone
      if (want) w.stuck = 0; else w.stuck += dt;
    } else if (w.mode === "held" || w.mode === "ask" || w.mode === "chosen") turnTo = 0;
    w.v += Math.max(-dt * 3.2, Math.min(dt * 1.7, want - w.v)); if (w.mode !== "walk") w.v = Math.max(0, w.v - dt * 4);
    if (w.path && w.mode === "walk") {
      const p = w.path.at(w.gone + w.v * dt); if (this.walkers.some((o) => { if (o === w || o.mode === "off") return false; const g = this.gap(p, o, w.i, o.i); return g < 1 && g < this.gap(w, o, w.i, o.i); })) { w.v = 0; } else { w.gone += w.v * dt; w.x = p.x; w.z = p.z; } // the last word: nobody ever steps into anyone
      if (w.gone >= w.path.len - 0.012) { const f = w.then; w.path = null; w.then = null; w.v = 0; if (f) f(); else { w.been[this.zone(w)] = t; this.stand(w, w.rest + this.rnd() * 0.5); } }
    }
    // the turn is eased, and the feet step along while it happens
    const d = near(w.yaw, turnTo), r = Math.max(-TURN, Math.min(TURN, d * 7)) * dt; w.yaw += Math.abs(r) > Math.abs(d) ? d : r; const spin = Math.min(0.42, Math.abs(d) * 0.55), aim = Math.max(Math.min(1, w.v / 0.5), w.mode === "chosen" ? 0 : spin);
    const p = w.pose; p.walk += (aim - p.walk) * (1 - Math.exp(-dt * 12)); p.stride += ((w.v > 0.06 ? w.v / Math.max(0.2, Math.min(1, w.v / 0.5)) : spin * 1.6) * dt * Math.PI * 2) / STRIDE;
    // eyes and head: at the visitor, at the other person, or slowly around
    const see = near(w.yaw, 0), calm = w.mode === "stand" ? Math.sin((t - w.gaze) * 1.5 + w.i) * 0.8 : 0, side = w.mode === "line" ? w.until * 0.95 : 0, toYou = w.mode === "held" || w.mode === "ask" || w.mode === "chosen" ? 1 : w.mode === "walk" && Math.abs(see) < 1.7 ? 0.55 : 0; w.look.current = { x: Math.max(-1, Math.min(1, see * 0.8 * toYou + calm + side)), y: w.mode === "chat" ? 0.08 : w.mode === "line" ? 0.1 : 0.42 };
  }
}
