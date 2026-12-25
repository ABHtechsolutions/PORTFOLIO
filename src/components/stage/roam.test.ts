import { describe, expect, it } from "vitest";
import { apart, FOUR, fieldOf, GAP, Roam, SIN, TOP, type Walker } from "./roam";

const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const SIZES = [[360, 640], [360, 740], [844, 390], [667, 375], [932, 430], [390, 844], [768, 1024], [1366, 650], [1440, 900], [1920, 1080]] as const, N = 19, near = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
describe.each(SIZES)("people on a %i x %i screen, for two minutes", (w, h) => {
  const f = fieldOf(w, h), r = new Roam(f, seeded(w + h + Number(process.env.SEED ?? 0))); r.walkers.forEach((o) => { o.ready = true; }); r.line(FOUR, GAP);
  const px = Array(N).fill(0), here = Array(N).fill(0), still = Array(N).fill(0), longest = Array(N).fill(0), zones = Array(9).fill(0), partners = Array.from({ length: N }, () => [] as number[]), count: number[] = [], back = Array(N).fill(0), known = new Set<object>(), asks = new Set<object>(), y = (z: number) => h / 2 + z * SIN * f.u, faces: number[] = [];
  const doing: Record<string, number> = {}; const why: string[] = []; let together = 0, pairs = 0, close = 0, tight = 9, walking = 0, people = 0, fast = 0, high = 9999, most = 0, repeats = 0, wide = 0, last = r.walkers.map((o) => ({ x: o.x, z: o.z, on: false }));
  const X = (o: Walker) => o.x * f.u, inside = (o: Walker) => Math.abs(X(o)) + f.names[o.i] / 2 <= w / 2;
  for (let i = 0; i < 60 * 123; i++) {
    if (i === 60) { r.gather(); together = r.on().length; } r.update(1 / 60); const on = r.on(), settled = i > 60 * 6; if (settled) count.push(on.filter(inside).length); most = Math.max(most, r.talks.length);
    if (r.ask?.there) asks.add(r.ask);
    for (const k of r.talks) if (k.there === 2 && !known.has(k)) { known.add(k); for (const [a, b] of [[k.a, k.b], [k.b, k.a]]) { if (partners[a.i].at(-1) === b.i) repeats++; partners[a.i].push(b.i); } }
    for (const a of on) {
      const l = last[a.i], d = Math.hypot(a.x - l.x, a.z - l.z); if (l.on) { fast = Math.max(fast, d * 60); px[a.i] += Math.hypot((a.x - l.x) * f.u, (a.z - l.z) * SIN * f.u); }
      if (settled) { people++; const moving = l.on && d * 60 > 0.15; if (moving) walking++; else doing[a.mode] = (doing[a.mode] ?? 0) + 1; }
      here[a.i]++; still[a.i] = !l.on || d > 0.0005 || a.mode === "chat" ? 0 : still[a.i] + 1 / 60; if (settled && still[a.i] > longest[a.i]) { longest[a.i] = still[a.i]; why[a.i] = a.mode + (a.slip ? " slip" : ""); } zones[r.zone(a)]++; back[a.i] = a.mode === "stand" ? back[a.i] + 1 : 0; if (back[a.i] > 60) faces.push(near(a.yaw));
      high = Math.min(high, y(a.z) - f.tall); if (a.mode === "chat" || (a.mode === "stand" && still[a.i] > 2)) { wide = Math.max(wide, Math.abs(X(a)) + f.names[a.i] / 2); }
      if (i > 60 * 11) for (const b of on) if (a.i < b.i) { const g = apart(a, b, a.i, b.i, f); pairs++; if (g < 0.98) { close++; tight = Math.min(tight, g); } }
    }
    last = r.walkers.map((o) => ({ x: o.x, z: o.z, on: o.mode !== "off" }));
  }
  const speed = px.map((v, i) => (v / Math.max(1, here[i])) * 60), sum = zones.reduce((a, b) => a + b, 0), min = Math.min(...count), mean = count.reduce((a, b) => a + b, 0) / count.length;
  if (process.env.SHOW) process.stderr.write(JSON.stringify({ size: [w, h], why: why[longest.indexOf(Math.max(...longest))], close: +((close / pairs) * 100).toFixed(1), tight: +tight.toFixed(2), walking: +(walking / people).toFixed(2), doing: Object.fromEntries(Object.entries(doing).map(([k, v]) => [k, +(v / people).toFixed(2)])), tall: Math.round(f.tall), rows: f.rows, on: [min, mean.toFixed(1), Math.max(...count)], together, pxs: [Math.min(...speed).toFixed(0), Math.max(...speed).toFixed(0)], longest: longest.map((v) => +v.toFixed(1)).sort((a, b) => b - a).slice(0, 5), talks: known.size, asks: asks.size, repeats, wide: Math.round(wide), zones: zones.map((v) => (v / sum).toFixed(2)).join(" ") }) + "\n");
  it("the first ones arrive in the same moment, and later the others come by", () => { expect(together).toBe(f.show); expect(min).toBeGreaterThanOrEqual(f.show - 3); expect(Math.max(...count)).toBeLessThanOrEqual(f.show); expect(here.filter((v) => v > 0).length).toBeGreaterThan(f.show + 3); expect(asks.size).toBeGreaterThanOrEqual(f.show < 6 ? 9 : 12); });
  it("everyone keeps walking", () => { expect(Math.max(...longest)).toBeLessThan(16); expect(walking / people).toBeGreaterThan(0.45); });
  it("no part of the ground stays empty", () => { expect(zones.filter((v) => v / sum > 0.02).length).toBeGreaterThanOrEqual(8); });
  it("nobody covers another person or their name, except for a moment when somebody was boxed in", () => { expect(tight).toBeGreaterThan(0.54); expect(close / pairs).toBeLessThan(0.09); });
  it("heads stay below the buttons and names stay on screen", () => { expect(high).toBeGreaterThanOrEqual(TOP - 1); expect(wide).toBeLessThanOrEqual(w / 2); });
  it("whoever pauses looks at the visitor", () => { expect(Math.max(...faces)).toBeLessThan(0.55); });
  it("nobody jumps", () => { expect(fast).toBeLessThan(3); });
  it("people chat, never in too many places or twice in a row", () => { expect(known.size).toBeGreaterThanOrEqual(1); expect(most).toBeLessThanOrEqual(f.talks); expect(repeats).toBe(0); });
});
describe("interruptions", () => {
  const run = (r: Roam, s: number) => { const from = r.walkers.map((o) => ({ x: o.x, z: o.z })), d = Array(N).fill(0); for (let i = 0; i < s * 60; i++) { r.update(1 / 60); r.walkers.forEach((o, k) => { d[k] += Math.min(1, Math.hypot(o.x - from[k].x, o.z - from[k].z)); from[k] = { x: o.x, z: o.z }; }); } return d; };
  const start = () => { const r = new Roam(fieldOf(1440, 900), seeded(5)); r.walkers.forEach((o) => { o.ready = true; }); r.line(FOUR, GAP); r.gather(); run(r, 10); return r; };
  it("hovering stops only that person, and they walk on afterwards", () => { const r = start(), i = r.on()[0].i; r.hold(i); run(r, 0.5); const d = run(r, 8); expect(d[i]).toBeLessThan(0.01); expect(r.walkers[i].grow).toBeGreaterThan(1.05); expect(d.filter((v) => v > 1).length).toBeGreaterThanOrEqual(4); r.hold(-1); expect(run(r, 12)[i]).toBeGreaterThan(1); });
  it("life goes on after the window changes its size", () => { const r = start(); for (const [w, h] of [[768, 1024], [360, 740], [1920, 1080]]) { const f = fieldOf(w, h); r.resize(f); expect(r.on().length).toBeLessThanOrEqual(f.show); const d = run(r, 30); expect(r.on().length).toBeGreaterThanOrEqual(f.show - 2); expect(d.filter((v) => v > 1).length).toBeGreaterThanOrEqual(f.show - 1); } });
  it("life goes on after Change character", () => { const r = start(); r.choose(r.on()[0].i); run(r, 1); r.reset(); const d = run(r, 30); expect(r.on().length).toBeGreaterThanOrEqual(r.f.show - 1); expect(d.filter((v) => v > 1).length).toBeGreaterThanOrEqual(r.f.show - 1); });
});
