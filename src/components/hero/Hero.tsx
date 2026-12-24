"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Guard } from "@/components/characters/Figure";
import { REST, type Look, type Pose } from "@/components/characters/rig";
import { Button } from "@/components/site/Button";
import type { AudienceId } from "@/data/audiences";
import { useAudience, useGateOpen } from "@/lib/audience";
import { isShoot, useGfx } from "@/lib/gfx";
import { isQuick, linkStage, useStage } from "@/lib/stage";
import type { Act } from "./HeroMan";
import { even, inkAt, lengthOf, ramp, read, type Dot, type Kind } from "./ink";
import { Paper } from "./paper";
import { growSite, PLAN, SHEET, Site } from "./Site";

const HeroMan = dynamic(() => import("./HeroMan"), { ssr: false });
const SEEN = "abh-hero-seen", FACE: Partial<Pose> = { prop: 0, near: 1, awake: 1, brow: 0, bow: 0, wink: 0, talk: 0 }, still = () => matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v: number) => Math.max(-1, Math.min(1, v));
/** How long the change takes, how long to wait after a line for another one, and when the character begins to draw alone. Seconds. */
const CHANGE = 2.5, WAIT = 0.62, HOLD = 1.1, ALONE = 4;
const ROWS = ["Draw anything.", "We’ll make it", "a website."];
/** What the character draws, in a box from -1 to 1: a wobbly shape, a zigzag, a wave. */
const OWN: ((t: number) => [number, number])[] = [
  (t) => { const a = -2.6 + t * 6.5, r = 1 + 0.07 * Math.sin(a * 3 + 1) - 0.1 * t; return [Math.cos(a) * r, Math.sin(a) * r * 0.92]; },
  (t) => { const v = t * 5, i = Math.floor(v), k = v - i, up = i % 2 ? 1 - k : k; return [-1 + 2 * t, 0.8 - 1.6 * (up * up * (3 - 2 * up)) + 0.1 * Math.sin(t * 9)]; },
  (t) => [-1 + 2 * t, 0.35 * Math.sin(t * 7.5) - 0.2 + 0.3 * t],
];
type Found = { kind: Kind; n: number };

/** An empty page. The visitor scribbles on it, and the same line becomes a website. */
export function Hero({ initial }: { initial?: AudienceId }) {
  const who = useAudience(initial), gate = useGateOpen(), env = useGfx(), { guest } = useStage(), id: AudienceId = who?.id ?? "other", root = useRef<HTMLElement>(null), man = useRef<HTMLDivElement>(null), pad = useRef<HTMLDivElement>(null), sheet = useRef<HTMLCanvasElement>(null), site = useRef<HTMLDivElement>(null), paper = useRef<Paper | null>(null);
  const [pose] = useState<Pose>(() => ({ ...REST, ...FACE, smile: 0 })), [act] = useState<Act>(() => ({ bow: 1, out: 0, draw: 0, at: { x: 0.3, y: 0.4 }, proud: 0, away: 0, pop: 0 })), look = useRef<Look>({ x: 0, y: 0 }), tip = useRef({ x: 0.36, y: 0.6 });
  const tl = useRef<gsap.core.Timeline | null>(null), own = useRef<gsap.core.Timeline | null>(null), feel = useRef<gsap.core.Timeline | null>(null), grow = useRef<gsap.core.Timeline | null>(null), awake = useRef(false), there = useRef(""), began = useRef(false), watch = useRef<{ x: number; y: number } | null>(null), done = useRef<gsap.core.Tween | null>(null), quiet = useRef(0), alone = useRef(0), turn = useRef(0), count = useRef(0), drew = useRef(false), pen = useRef({ id: -1, t: 0, x: 0, y: 0 });
  const [drawn, setDrawn] = useState(""), [calmly, setCalmly] = useState(false), [open, setOpen] = useState(false), [found, setFound] = useState<Found | null>(null), [phase, setPhase] = useState<"" | "busy" | "done">("");
  const live = !!env?.gl && !env.still, figure = live && (!gate || guest !== ""); // while the colour covers the screen, the person is already being prepared behind it

  // ---------- the sheet ----------
  const measure = useCallback(() => {
    const el = root.current, p = paper.current, b = pad.current; if (!el || !p || !b) return; const o = el.getBoundingClientRect(), r = b.getBoundingClientRect(); if (!o.width) return; const phone = innerWidth < 900, m = phone ? 14 : 0, w = Math.min(r.width - 2 * m, ((r.height - 2 * m) * SHEET.w) / SHEET.h), h = (w * SHEET.h) / SHEET.w, x = r.left - o.left + (r.width - w) / 2, y = r.top - o.top + (r.height - h) / 2, W = o.width, H = o.height;
    p.size(W, H + 60); const s = site.current; if (s) Object.assign(s.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    const mid = x + w / 2, end = W / 2, from = y + h * 0.5; p.place({ x, y, w, h }, Array.from({ length: 60 }, (_, i) => { const t = i / 59, e = ramp(t, 0.12, 0.92); if (phone) { const side = Math.min(20, W * 0.05); return { x: mid + (side - mid) * ramp(t, 0, 0.34) + (end - side) * ramp(t, 0.84, 1), y: from + (H + 52 - from) * t, w: 6 }; } /* past the person, not over them */ return { x: mid + (end - mid) * e + Math.sin(t * Math.PI * 2) * Math.min(70, W * 0.06) * (1 - t), y: from + (H + 52 - from) * t, w: 6 }; }));
  }, []);
  useLayoutEffect(() => { if (sheet.current) paper.current = new Paper(sheet.current); measure(); const ro = new ResizeObserver(measure); if (root.current) ro.observe(root.current); if (pad.current) ro.observe(pad.current); void document.fonts.ready.then(measure); return () => ro.disconnect(); }, [measure]);
  useLayoutEffect(() => {
    const el = root.current, p = paper.current; if (!el || !p) return; const c = getComputedStyle(el).getPropertyValue("--accent").trim() || "#2F55E8"; p.ink = c; p.dirty = true; // the pointer is a marker in the same colour
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'><g stroke='#fff' stroke-width='1.6' stroke-linejoin='round'><path d='M3 37l3-9 6 6z' fill='${c}'/><path d='M6 28L27 7l6 6-21 21z' fill='#111'/><path d='M24 10l3-3 6 6-3 3zM27 7l3-3a3 3 0 0 1 4 0l2 2a3 3 0 0 1 0 4l-3 3z' fill='${c}'/></g></svg>`; el.style.setProperty("--marker", `url("data:image/svg+xml,${encodeURIComponent(svg)}") 3 37, crosshair`);
  }, [id, who, gate]);

  // ---------- the character ----------
  const say = useCallback((line: string, at = 0) => { look.current.say = line; feel.current?.kill(); feel.current = gsap.timeline({ delay: at }).to(pose, { talk: 1, duration: 0.12 }, 0).to(pose, { talk: 0, duration: 0.2 }, Math.min(2.6, 0.35 + line.length * 0.068)); }, [pose]);
  const lower = useCallback(() => { own.current?.kill(); own.current = null; gsap.to(act, { draw: 0, duration: 0.55, ease: "power2.inOut", overwrite: "auto" }); }, [act]);
  /** The finished website folds up again, and its line gets thinner until it is gone. */
  const fold = useCallback(() => {
    clearTimeout(quiet.current); done.current?.kill(); const p = paper.current; if (!p) return; const d = p.now; p.now = null; p.strokes = []; p.dirty = true; feel.current?.kill(); setPhase(""); if (!d) return; p.old = d; gsap.to(act, { proud: 0, duration: 0.4 }); gsap.to(pose, { talk: 0, brow: 0, smile: 0.6, duration: 0.3 });
    if (still()) { p.old = null; grow.current?.progress(0); if (site.current) site.current.style.visibility = "hidden"; return; }
    gsap.timeline({ onUpdate: () => { p.dirty = true; }, onComplete: () => { if (p.old === d) p.old = null; p.dirty = true; } }).to(d, { f: 0.12, duration: 0.6, ease: "power2.inOut" }, 0).to(d, { gone: 1, duration: 0.25, ease: "power1.in" }, 0.42);
  }, [act, pose]);
  /** Nobody is drawing any more: the scribble is read, and becomes what it looks like. */
  const change = useCallback(() => { clearTimeout(quiet.current); const p = paper.current; if (!p || p.now || !p.strokes.some((s) => s.length)) return; pen.current.id = -1; root.current?.removeAttribute("data-pen"); const kind = read(p.strokes, Math.max(46, p.win.w * 0.155)); p.turn(kind); count.current++; setFound({ kind, n: count.current }); setPhase("busy"); }, []);
  useLayoutEffect(() => {
    const p = paper.current, el = site.current; if (!found || !p?.now || !el) return; const d = p.now, plan = PLAN[found.kind]; grow.current?.kill(); grow.current = growSite(el); p.dirty = true; const n = d, b = p.win, mid = { x: b.x + b.w / 2, y: b.y + b.h / 2 }; watch.current = mid;
    const end = () => { setPhase("done"); watch.current = null; };
    if (still()) { const o = { v: 1 }, show = () => { p.veil = o.v; el.style.opacity = String(p.now === n && n.f === 1 ? o.v : 0); p.dirty = true; }; const q = gsap.timeline({ onUpdate: show, onComplete: end }).to(o, { v: 0, duration: 0.35 }, 0).call(() => { n.f = 1; }, [], 0.36).to(o, { v: 1, duration: 0.45 }, 0.4); return () => { q.kill(); p.veil = 1; el.style.opacity = ""; }; }
    lower(); gsap.to(act, { out: 0, duration: 0.5, ease: "power2.inOut" }); look.current.say = "Oh"; feel.current?.kill();
    feel.current = gsap.timeline().to(pose, { brow: 1.5, smile: 0.15, awake: 2.2, duration: 0.2, ease: "power2.out" }, 0.08).to(pose, { talk: 0.8, duration: 0.12 }, 0.12).to(pose, { talk: 0, duration: 0.25 }, 0.75).to(pose, { brow: 0.2, awake: 1, duration: 0.5, ease: "sine.inOut" }, 1.35).to(pose, { smile: 1, duration: 0.5, ease: "sine.inOut" }, 1.4).to(act, { proud: 1, duration: 0.6, ease: "back.out(1.5)" }, 1.6).call(() => say(plan.says), [], CHANGE - 0.15);
    done.current = gsap.to(n, { f: 1, duration: CHANGE, ease: "none", onUpdate: () => { p.dirty = true; }, onComplete: end }); return undefined;
  }, [found, act, pose, lower, say]);

  /** The character draws one line, and everything else happens as if the visitor had drawn it. */
  const demo = useCallback((asked = false) => {
    const p = paper.current, el = root.current; if (!p || !el || pen.current.id >= 0 || p.strokes.length || (p.now && !asked)) return; clearTimeout(alone.current); drew.current = true; if (p.now) fold(); own.current?.kill(); setPhase("busy");
    const b = p.win, shape = OWN[(turn.current++ + (["developer", "data", "it-company", "ui-designer"].includes(id) ? 1 : 0)) % OWN.length], phone = innerWidth < 900, cx = b.x + b.w * (phone ? 0.52 : 0.66), cy = b.y + b.h * (phone ? 0.5 : 0.42), rx = b.w * (phone ? 0.34 : 0.27), ry = b.h * 0.34, dots: Dot[] = even(Array.from({ length: 140 }, (_, i) => { const [x, y] = shape(i / 139); return { x: cx + x * rx, y: cy + y * ry, w: 6 + 2 * Math.sin(i * 0.11 + 1) }; }), 150);
    if (still()) { p.strokes = [dots]; p.dirty = true; quiet.current = window.setTimeout(change, 700); return; }
    const m = man.current!, o = { v: 0 }, at = (d: Dot) => { Object.assign(act.at, { x: (d.x - m.offsetLeft) / m.offsetWidth, y: (d.y - m.offsetTop) / m.offsetHeight }); watch.current = d; }; at(dots[0]);
    own.current = gsap.timeline().to(act, { draw: 1, duration: 0.5, ease: "power2.inOut" }, asked && p.old ? 0.3 : 0).to(o, { v: 1, duration: 1.35, ease: "sine.inOut", onStart: () => { p.strokes = [[]]; }, onUpdate: () => { const n = Math.max(1, Math.round(o.v * (dots.length - 1)) + 1); p.strokes[0] = dots.slice(0, n); at(dots[n - 1]); p.dirty = true; } }, ">").call(change, [], ">0.18");
  }, [act, change, fold, id]);

  // ---------- the opening ----------
  const finish = useCallback(() => { document.documentElement.classList.remove("hero-wait"); awake.current = true; watch.current = null; requestAnimationFrame(() => setOpen(true)); try { sessionStorage.setItem(SEEN, "1"); } catch { /* plays again next time */ } if (!still()) { clearTimeout(alone.current); alone.current = window.setTimeout(() => { if (!drew.current && scrollY < innerHeight * 0.3 && !document.hidden) demo(); }, ALONE * 1000); } }, [demo]);
  const rest = useCallback(() => { tl.current?.kill(); Object.assign(pose, FACE, { shut: 0, smile: 0.7 }); Object.assign(act, { bow: 0, out: 1 }); requestAnimationFrame(() => setCalmly(true)); finish(); }, [pose, act, finish]);
  /** The head comes up, blinks, sees the visitor and holds out the marker. */
  const rise = useCallback((lag = 0) => {
    if (awake.current || !began.current || tl.current || !there.current) return;
    tl.current = gsap.timeline({ delay: lag, onComplete: () => { tl.current = null; } }).to(act, { pop: 1, duration: 0.12, ease: "power2.out" }, 0).to(act, { pop: 0, duration: 0.4, ease: "elastic.out(1,.5)" }, 0.12).to(act, { bow: -0.05, duration: 0.65, ease: "power2.inOut" }, 0.02).to(act, { bow: 0, duration: 0.3, ease: "sine.inOut" }, 0.67)
      .to(pose, { shut: 1, duration: 0.08, yoyo: true, repeat: 1 }, 0.62).to(pose, { shut: 1, duration: 0.07, yoyo: true, repeat: 1 }, 0.84).to(pose, { smile: 0.9, duration: 0.4, ease: "sine.inOut" }, 0.9).to(pose, { brow: 0.8, duration: 0.18, yoyo: true, repeat: 1 }, 0.92).to(act, { out: 1, duration: 0.55, ease: "back.out(1.4)" }, 0.95).call(finish, [], 1.4);
  }, [act, pose, finish]);
  const play = useCallback((quick: boolean) => {
    const html = document.documentElement; tl.current?.kill(); tl.current = null; own.current?.kill(); clearTimeout(alone.current); awake.current = false; drew.current = false; requestAnimationFrame(() => { setCalmly(false); setOpen(false); }); Object.assign(pose, FACE, { shut: 0, smile: 0 }); Object.assign(act, { bow: 1, out: 0, draw: 0, proud: 0 }); fold(); root.current?.style.setProperty("--lag", quick ? "0.28s" : "0s"); html.classList.add("hero-wait"); began.current = true; rise(quick ? 0.72 : 0);
  }, [pose, act, rise, fold]);
  useLayoutEffect(() => {
    if (gate) return; const quick = isQuick(); let seen = false; try { seen = sessionStorage.getItem(SEEN) === "1"; } catch { /* plays */ }
    if (still() || isShoot() || (seen && !quick)) rest(); else play(quick); const slow = window.setTimeout(() => { if (!awake.current && !tl.current) finish(); }, 5000); // without a person the page is just as ready to be drawn on
    return () => { tl.current?.kill(); tl.current = null; own.current?.kill(); clearTimeout(slow); clearTimeout(alone.current); clearTimeout(quiet.current); };
  }, [gate, play, rest, finish]);
  const ready = useCallback(() => { there.current = id; setDrawn(id); const r = man.current?.getBoundingClientRect(); if (document.documentElement.dataset.gate) linkStage({ guest: "landed", at: r && { x: r.left + tip.current.x * r.width, y: r.top + tip.current.y * r.height } }); rise(); }, [id, rise]);
  useEffect(() => { if (there.current !== id) there.current = ""; }, [id]);

  // ---------- drawing ----------
  useEffect(() => {
    const el = root.current; if (!el) return; const p = paper.current!, big = () => (innerWidth < 900 ? 8 : Math.max(9, Math.min(13, innerWidth / 140))); let o = { left: 0, top: 0 }, hold = 0;
    const add = (x: number, y: number, t: number) => { const s = p.strokes[p.strokes.length - 1], q = pen.current, last = s?.[s.length - 1]; if (!s) return; const d = last ? Math.hypot(x - last.x, y - last.y) : 0; if (last && d < 2) return; const want = inkAt(d / Math.max(1, t - q.t), big()); s.push({ x, y, w: last ? last.w + (want - last.w) * 0.22 : big() * 0.8 }); q.t = t; watch.current = s[s.length - 1]; p.dirty = true; };
    const down = (e: PointerEvent) => {
      if (e.button || !e.isPrimary || (e.target as Element).closest("a,button") || document.documentElement.dataset.gate || (e.pointerType === "touch" && !(e.target as Element).closest(".hero-pad"))) return; clearTimeout(quiet.current); clearTimeout(alone.current); clearTimeout(hold); drew.current = true; if (own.current) { lower(); p.strokes = []; } if (p.now) fold(); if (tl.current) { tl.current.progress(1); }
      const r = el.getBoundingClientRect(); o = { left: r.left, top: r.top }; pen.current = { id: e.pointerId, t: e.timeStamp, x: 0, y: 0 }; p.strokes.push([]); add(e.clientX - o.left, e.clientY - o.top, e.timeStamp); try { el.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } el.dataset.pen = ""; setPhase("busy"); gsap.to(act, { out: 0, duration: 0.5, ease: "power2.inOut" });
    };
    const move = (e: PointerEvent) => { if (e.pointerId !== pen.current.id) return; const all = e.getCoalescedEvents?.() ?? []; for (const c of all.length ? all : [e]) add(c.clientX - o.left, c.clientY - o.top, c.timeStamp); clearTimeout(hold); hold = window.setTimeout(() => { if (lengthOf(p.strokes[p.strokes.length - 1] ?? []) > 60) change(); }, HOLD * 1000); };
    const up = (e: PointerEvent) => { if (e.pointerId !== pen.current.id) return; pen.current.id = -1; delete el.dataset.pen; clearTimeout(hold); clearTimeout(quiet.current); quiet.current = window.setTimeout(change, WAIT * 1000); }, select = (e: MouseEvent) => { if (!e.button && !(e.target as Element).closest("a,button")) e.preventDefault(); };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("mousedown", select);
    return () => { clearTimeout(hold); el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("mousedown", select); };
  }, [act, change, fold, lower]);

  // every frame: the eyes, the ink, and how far the page has moved on
  useEffect(() => {
    const el = root.current, p = paper.current; if (!el || !p || gate) return; const fine = matchMedia("(pointer: fine)").matches, calm = still(), aim = { x: 0, y: 0 }; let seen = false, clock = 0, high = el.offsetHeight, last = -1, shown = -1;
    const to = (x: number, y: number) => { const r = man.current!.getBoundingClientRect(); return { x: clamp((x - r.left - r.width * 0.6) / (innerWidth * 0.34)), y: clamp((r.top + r.height * 0.36 - y) / (innerHeight * 0.42)) }; }, move = (e: PointerEvent) => { if (e.pointerType !== "touch") Object.assign(aim, to(e.clientX, e.clientY)); };
    const tick = (time: number, ms: number) => {
      if (!man.current) return; // the page is being left
      const dt = Math.max(0, Math.min(0.05, ms / 1000)), k = 1 - Math.exp(-dt / 0.1); clock += dt; const far = Math.min(1, Math.max(0, scrollY / (high * 0.72))), now = p.now;
      if (far !== last) { last = far; p.dirty = true; if (calm) p.run = 0; else { p.run = ramp(far, 0.4, 1); const m = man.current!; p.tip.x = m.offsetLeft + tip.current.x * m.offsetWidth; p.tip.y = m.offsetTop + tip.current.y * m.offsetHeight; } el.dataset.away = String(far > 0.05); }
      // on the way down the website folds back into the line it came from, and on the way up it grows again
      const full = now?.f ?? 0; if (now && !calm) now.f = Math.min(full, 1 - 0.88 * ramp(far, 0.03, 0.46)); const f = now?.f ?? p.old?.f ?? 0; if (f !== shown && grow.current) { shown = f; grow.current.progress(Math.min(1, Math.max(0, (f - 0.47) / 0.53))); site.current!.style.visibility = f > 0.47 ? "visible" : "hidden"; }
      p.paint(time); if (now) now.f = full; if (calm) return; act.away = far; if (now && full < 0.4) p.dirty = true;
      let v = fine ? aim : { x: Math.sin(clock * 0.55) * 0.5 * Math.abs(Math.sin(clock * 0.21)), y: Math.sin(clock * 0.37) * 0.18 }; if (watch.current) { const r = el.getBoundingClientRect(); v = to(r.left + watch.current.x, r.top + watch.current.y); } else if (!awake.current) v = act.bow > 0.3 ? { x: -0.25, y: -0.7 } : { x: 0, y: 0 };
      const l = look.current; l.x += (v.x * (1 - far) - l.x) * k; l.y += (v.y * (1 - far) - far - l.y) * k;
    };
    const size = () => { high = el.offsetHeight; last = -1; }, io = new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; if (seen) gsap.ticker.add(tick); else gsap.ticker.remove(tick); }, { rootMargin: "120px 0px" }); io.observe(el);
    addEventListener("resize", size); if (fine) addEventListener("pointermove", move, { passive: true }); return () => { io.disconnect(); gsap.ticker.remove(tick); removeEventListener("resize", size); removeEventListener("pointermove", move); };
  }, [gate, act]);

  const plan = found && PLAN[found.kind], ended = phase === "done" && plan;
  return (
    <section ref={root} data-guide="hero" className="hero" aria-labelledby="hero-title">
      <div className="hero-words">
        <h1 id="hero-title" className="hero-title">{ROWS.map((r, i) => <span key={r} className="hero-row" style={{ "--i": i } as React.CSSProperties}><span>{r} </span></span>)}</h1>
        <p className="hero-line">ABH Tech Solutions turns one clear idea into a website for your business.</p>
        <div className="hero-go"><Button href="/contact" className="min-h-[52px]">Tell us your idea</Button><Link href="/work" className="hero-link">See our work <span aria-hidden>→</span></Link></div>
      </div>
      <div ref={man} className="hero-man">
        {/* eslint-disable-next-line @next/next/no-img-element -- a ready-made picture for devices without 3D, with reduced motion, and until the 3D one is there */}
        {env && !gate && (!live || (calmly && drawn !== id)) && <img src={`/characters/hero/${id}.webp?v=5`} alt="" className="hero-still" />}
        {figure && <Guard><HeroMan key={id} id={id} pose={pose} look={look} act={act} tip={tip} low={env!.low} still={isShoot()} onReady={ready} /></Guard>}
      </div>
      <div className="hero-draw" data-on={open || phase !== ""} data-phase={phase}>
        <div ref={pad} className="hero-pad"><p className="hero-note" data-on={open && phase === ""}>Your turn.</p><p className="hero-quip" data-on={!!ended}>{plan?.says}</p></div>
        <div className="hero-after">
          <p role="status" className="hero-label" data-on={!!ended}>{ended ? <>Your scribble, as {ended.name.startsWith("online") ? "an" : "a"} {ended.name}. <span>Just a preview.</span></> : ""}</p>
          {ended ? <p className="hero-next"><button type="button" onClick={() => { fold(); gsap.to(act, { out: 1, duration: 0.6, ease: "back.out(1.4)" }); }}>Draw again</button><Link href="/contact">Make it real <span aria-hidden>→</span></Link></p> : <p className="hero-next"><button type="button" data-off={phase === "busy"} disabled={phase === "busy"} onClick={() => demo(true)}>Draw one for me</button></p>}
        </div>
      </div>
      <canvas ref={sheet} aria-hidden className="hero-ink" />
      <div ref={site} aria-hidden className="hero-site">{found && <Site key={found.n} kind={found.kind} />}</div>
    </section>
  );
}
