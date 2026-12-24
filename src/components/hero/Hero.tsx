"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Guard } from "@/components/characters/Figure";
import { REST, type Look, type Pose } from "@/components/characters/rig";
import { Button } from "@/components/site/Button";
import type { AudienceId } from "@/data/audiences";
import { SERVICES } from "@/data/services";
import { useAudience, useGateOpen } from "@/lib/audience";
import { isShoot, useGfx } from "@/lib/gfx";
import { isQuick, linkStage, useStage } from "@/lib/stage";
import type { Act } from "./HeroMan";
import { route, type Rect } from "./line";

const HeroMan = dynamic(() => import("./HeroMan"), { ssr: false });
const SEEN = "abh-hero-seen", FACE: Partial<Pose> = { prop: 0, near: 1, awake: 1, brow: 0, bow: 0, wink: 0 }, still = () => matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (v: number) => Math.max(-1, Math.min(1, v));
/** When the line begins, how long it takes, and how long it waits for the person at most. Seconds. */
const LINE = 0.95, DRAW = 1.25, PATIENCE = 2.6;
const CARDS = [
  { title: "Concept first", text: "See the idea before we build.", icon: "M9 18h6M10 21h4M8 14.500a6 6 0 1 1 8 0c-.8.8-1 1.500-1 2.500H9c0-1-.2-1.700-1-2.500Z" },
  { title: "Support after launch", text: "We stay with you.", icon: "M4 13v-1a8 8 0 0 1 16 0v1M4 13h3v6H5a1 1 0 0 1-1-1ZM20 13h-3v6h2a1 1 0 0 0 1-1ZM19 19c0 2-2 2.500-5 2.500" },
];
const ICONS = ["M3 5h18v14H3ZM3 9.500h18M6.500 7.200h.01M9 7.200h.01", "M5 8h14l1 13H4ZM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500", "M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 16.500h7M16.500 13v7"];
const Icon = ({ d }: { d: string }) => <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
type Drawing = ReturnType<typeof route> & { w: number; h: number };

/** The visitor's own character, and one line that leads from the word IDEA to a finished website. */
export function Hero({ initial }: { initial?: AudienceId }) {
  const who = useAudience(initial), gate = useGateOpen(), env = useGfx(), { guest } = useStage(), id: AudienceId = who?.id ?? "other", root = useRef<HTMLElement>(null), man = useRef<HTMLDivElement>(null), tag = useRef<HTMLSpanElement>(null), go = useRef<HTMLDivElement>(null), back = useRef<SVGPathElement>(null), front = useRef<SVGPathElement>(null), on = useRef<SVGPathElement>(null), win = useRef<SVGGElement>(null);
  const [pose] = useState<Pose>(() => ({ ...REST, ...FACE, smile: 0 })), [act] = useState<Act>(() => ({ bow: 1, wave: 0, away: 0 })), look = useRef<Look>({ x: 0, y: 0 }), run = useRef({ t: 0, split: 0, len: 0 }), tip = useRef<{ x: number; y: number } | null>(null), tl = useRef<gsap.core.Timeline | null>(null), awake = useRef(false), there = useRef(""), began = useRef(0), late = useRef(0), [drawn, setDrawn] = useState(""), [calmly, setCalmly] = useState(false), [art, setArt] = useState<Drawing | null>(null);
  const live = !!env?.gl && !env.still, figure = live && (!gate || guest !== ""); // while the colour covers the screen, the person is already being prepared behind it

  /** Shows the first part of the line, from 0 to 1: behind the person, and after them in front of the arm. */
  const show = useCallback((t: number) => { const r = run.current, a = back.current, b = front.current; r.t = t; if (!a || !b || !r.len) return; const l = r.len * t; a.style.strokeDasharray = `${l} ${r.len + 9}`; a.style.opacity = b.style.opacity = t > 0.002 ? "1" : "0"; b.style.strokeDasharray = `0 ${r.split} ${Math.max(0, l - r.split)} ${r.len + 9}`; if (t > 0 && t < 1) tip.current = a.getPointAtLength(l); }, []);
  const measure = useCallback(() => {
    const el = root.current, m = man.current, g = tag.current, b = go.current; if (!el || !m || !g || !b) return; const o = el.getBoundingClientRect(); if (!o.width) return;
    const rect = (e: HTMLElement): Rect => { let x = 0, y = 0; for (let n: HTMLElement | null = e; n && n !== el; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; }, head = rect(el.querySelector<HTMLElement>(".hero-title")!); // places in the layout, not on the screen: some parts may still be moving in
    setArt({ ...route({ tag: rect(g), man: rect(m), go: rect(b), gap: (head.y + head.h + rect(el.querySelector<HTMLElement>(".hero-line")!).y) / 2, width: o.width, height: o.height, phone: innerWidth < 900 }), w: o.width, h: o.height });
  }, []);
  useLayoutEffect(() => { measure(); const ro = new ResizeObserver(measure); if (root.current) ro.observe(root.current); void document.fonts.ready.then(measure); return () => ro.disconnect(); }, [measure]);
  useLayoutEffect(() => { const p = back.current; if (!p || !art) return; const len = p.getTotalLength(), r = run.current; r.len = len; r.split = 0; for (let l = len; l > 0; l -= 6) if (p.getPointAtLength(l).x <= art.front) { r.split = l; break; } show(r.t); if (awake.current) gsap.set(win.current, { opacity: 1 }); }, [art, show]);

  const finish = useCallback(() => { document.documentElement.classList.remove("hero-wait"); try { sessionStorage.setItem(SEEN, "1"); } catch { /* plays again next time */ } }, []);
  /** Everything finished at once: when coming back to the page, and without motion. */
  const rest = useCallback(() => { document.documentElement.classList.remove("hero-wait"); tl.current?.kill(); clearTimeout(late.current); Object.assign(pose, FACE, { shut: 0, smile: 0.75 }); Object.assign(act, { bow: 0 }); show(1); tip.current = null; gsap.set(win.current, { opacity: 1 }); gsap.set(root.current!.querySelectorAll(".hero-pop"), { scale: 1, opacity: 1 }); awake.current = true; requestAnimationFrame(() => setCalmly(true)); }, [pose, act, show]);
  /** The line draws itself, the head comes up and follows it, the window and the cards appear, then a smile for the visitor. */
  const rise = useCallback((anyway = false) => {
    if (awake.current || !began.current || tl.current || (!there.current && !anyway)) return; const s = { t: 0 }, wait = Math.max(0, LINE - (performance.now() - began.current) / 1000), pops = root.current!.querySelectorAll(".hero-pop");
    tl.current = gsap.timeline({ delay: wait, onComplete: () => { tl.current = null; finish(); } })
      .to(s, { t: 1, duration: DRAW, ease: "power1.inOut", onUpdate: () => show(s.t) }, 0).to(act, { bow: -0.06, duration: 0.7, ease: "power2.inOut" }, 0.05).to(act, { bow: 0, duration: 0.45, ease: "sine.inOut" }, 0.75)
      .to(win.current, { opacity: 1, duration: 0.3, ease: "sine.out" }, DRAW - 0.12).to(pops, { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.7)", stagger: 0.12 }, DRAW + 0.02)
      .call(() => { tip.current = null; awake.current = true; }, [], DRAW + 0.35).to(pose, { smile: 0.95, duration: 0.45, ease: "sine.inOut" }, DRAW + 0.4).to(pose, { brow: 0.8, duration: 0.2, yoyo: true, repeat: 1 }, DRAW + 0.45);
  }, [act, pose, show, finish]);
  const play = useCallback((lag: number) => {
    const el = root.current, html = document.documentElement; if (!el) return; tl.current?.kill(); tl.current = null; clearTimeout(late.current); awake.current = false; requestAnimationFrame(() => setCalmly(false)); Object.assign(pose, FACE, { shut: 0, smile: 0 }); Object.assign(act, { bow: 1, wave: 0 }); show(0); gsap.set(win.current, { opacity: 0 }); gsap.set(el.querySelectorAll(".hero-pop"), { scale: 0.4, opacity: 0 });
    // the heading may have begun before this script: count from the same moment
    const css = html.classList.contains("hero-wait") && !lag ? Number(el.querySelector(".hero-row > span")?.getAnimations?.()[0]?.currentTime ?? 0) : 0; el.style.setProperty("--lag", `${lag}s`); html.classList.add("hero-wait"); began.current = performance.now() - css + lag * 1000; late.current = window.setTimeout(() => rise(true), PATIENCE * 1000); rise();
  }, [pose, act, rise, show]);
  useLayoutEffect(() => {
    if (gate) return; const quick = isQuick(); let seen = false; try { seen = sessionStorage.getItem(SEEN) === "1"; } catch { /* plays */ }
    if (still() || (seen && !quick)) rest(); else play(quick ? 0.2 : 0); return () => { tl.current?.kill(); tl.current = null; clearTimeout(late.current); };
  }, [gate, play, rest]);
  const ready = useCallback(() => { there.current = id; setDrawn(id); if (document.documentElement.dataset.gate) linkStage({ guest: "landed" }); rise(); }, [id, rise]);
  useEffect(() => { if (there.current !== id) there.current = ""; }, [id]);

  // life: the eyes follow the line, then the pointer; a card or the page below draws them away
  const wave = useRef(0), card = useRef<Element | null>(null);
  useEffect(() => {
    const el = root.current; if (!el || gate) return; const fine = matchMedia("(pointer: fine)").matches, calm = still(), aim = { x: 0, y: 0 }; let seen = false, clock = 0, high = el.offsetHeight, last = -1;
    const face = () => { const r = man.current!.getBoundingClientRect(); return { x: r.left + r.width * 0.43, y: r.top + r.height * 0.36 }; }, to = (x: number, y: number) => { const f = face(); return { x: clamp((x - f.x) / (innerWidth * 0.36)), y: clamp((f.y - y) / (innerHeight * 0.45)) }; };
    const move = (e: PointerEvent) => { if (e.pointerType !== "touch") Object.assign(aim, to(e.clientX, e.clientY)); };
    const tick = (_: number, ms: number) => {
      const dt = Math.min(0.05, ms / 1000), k = 1 - Math.exp(-dt / 0.13); clock += dt; const far = Math.min(1, Math.max(0, scrollY / (high * 0.62))); if (far !== last) { last = far; on.current?.style.setProperty("stroke-dashoffset", String(1 - far)); if (on.current) on.current.style.opacity = far > 0.004 ? "1" : "0"; } if (calm) return; act.away = far;
      let v = fine ? aim : { x: Math.sin(clock * 0.55) * 0.6 * Math.abs(Math.sin(clock * 0.21)), y: Math.sin(clock * 0.37) * 0.18 }; if (tip.current) { const r = el.getBoundingClientRect(); v = to(r.left + tip.current.x, r.top + tip.current.y); } else if (!awake.current) v = { x: 0, y: -0.6 }; else if (card.current) { const r = card.current.getBoundingClientRect(); v = to(r.left + r.width / 2, r.top + r.height / 2); }
      if (wave.current > 0) wave.current -= dt; const l = look.current; l.x += (v.x * (1 - far) - l.x) * k; l.y += (v.y * (1 - far) - far - l.y) * k; act.wave += ((awake.current && wave.current > 0 ? 1 : 0) - act.wave) * k;
    };
    const size = () => { high = el.offsetHeight; }, io = new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; if (seen) gsap.ticker.add(tick); else gsap.ticker.remove(tick); }, { rootMargin: "120px 0px" }); io.observe(el);
    addEventListener("resize", size); if (fine) addEventListener("pointermove", move, { passive: true }); return () => { io.disconnect(); gsap.ticker.remove(tick); removeEventListener("resize", size); removeEventListener("pointermove", move); };
  }, [gate, act]);
  const hello = () => { if (awake.current && wave.current <= 0) wave.current = 1.5; }, glow = (v: boolean) => { if (root.current) root.current.dataset.glow = String(v); };
  const stroke = { fill: "none", stroke: "var(--accent)", strokeLinecap: "round", strokeLinejoin: "round" } as const, w = art?.win;

  return (
    <section ref={root} data-guide="hero" className="hero" aria-labelledby="hero-title">
      <div aria-hidden className="hero-sheet" />
      <div className="hero-words">
        <p className="hero-label">Concept-based website design</p>
        <h1 id="hero-title" className="hero-title">
          <span className="hero-row" style={{ "--i": 0 } as React.CSSProperties}><span>We turn your </span></span>
          <span className="hero-row hero-open" style={{ "--i": 1 } as React.CSSProperties}><span><span ref={tag} className="hero-tag"><span>idea</span></span> into </span></span>
          <span className="hero-row" style={{ "--i": 2 } as React.CSSProperties}><span>a website.</span></span>
        </h1>
        <p className="hero-line">ABH Tech Solutions designs and builds websites around what makes your business different.</p>
        <div ref={go} className="hero-go"><span onPointerEnter={() => glow(true)} onPointerLeave={() => glow(false)} onFocus={() => glow(true)} onBlur={() => glow(false)}><Button href="/contact" className="min-h-[52px]">Tell us your idea</Button></span><Link href="/work" className="hero-link">See our work <span aria-hidden>→</span></Link></div>
      </div>
      {art && <svg aria-hidden className="hero-svg hero-back" viewBox={`0 0 ${art.w} ${art.h}`}><path d={art.line} className="hero-glow" {...stroke} /><path ref={back} d={art.line} className="hero-stroke" {...stroke} style={{ opacity: 0 }} /></svg>}
      <div ref={man} className="hero-man" onPointerEnter={(e) => { if (e.pointerType === "mouse") hello(); }} onPointerDown={hello}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a ready-made picture for devices without 3D, with reduced motion, and until the 3D one is there */}
        {env && !gate && (!live || (calmly && drawn !== id)) && <img src={`/characters/hero/${id}.webp`} alt="" className="hero-still" />}
        {figure && <Guard><HeroMan key={id} id={id} pose={pose} look={look} act={act} low={env!.low} still={isShoot()} onReady={ready} /></Guard>}
      </div>
      {art && w && <svg aria-hidden className="hero-svg hero-front" viewBox={`0 0 ${art.w} ${art.h}`}>
        <path ref={on} d={art.down} pathLength={1} className="hero-stroke" {...stroke} strokeDasharray="1 1.1" strokeDashoffset={1} style={{ opacity: 0 }} />
        <g ref={win} style={{ opacity: 0 }}><rect x={w.x} y={w.y} width={w.w} height={w.h} rx={12} fill="#FFFFFF" /><path d={`M${w.x} ${w.y + w.h * 0.2}h${w.w}`} stroke="var(--accent)" strokeWidth={2} />{[0, 1, 2].map((i) => <circle key={i} cx={w.x + 13 + i * 9} cy={w.y + w.h * 0.1 + 1} r={2.6} fill="var(--accent)" />)}<g transform={`translate(${w.x} ${w.y + w.h * 0.2}) scale(${w.w / 100} ${(w.h * 0.8) / 60})`}><rect x="9" y="11" width="42" height="7" rx="3" fill="#111111" /><rect x="9" y="22" width="30" height="7" rx="3" fill="#111111" /><rect x="9" y="38" width="24" height="10" rx="5" fill="var(--accent)" /><rect x="59" y="11" width="32" height="37" rx="5" fill="color-mix(in srgb, var(--accent) 28%, #FFFFFF)" /></g></g>
        <path ref={front} d={art.line} className="hero-stroke" {...stroke} style={{ opacity: 0 }} /><path d={art.line} pathLength={1} className="hero-spark" fill="none" stroke="#FFFFFF" strokeLinecap="round" />
      </svg>}
      {CARDS.map((c, i) => <div key={c.title} className={`hero-card hero-card-${i + 1}`}><div className="hero-pop"><div className="hero-float" onPointerEnter={(e) => { card.current = e.currentTarget; }} onPointerLeave={() => { card.current = null; }}><Icon d={c.icon} /><p><b>{c.title}</b>{c.text}</p></div></div></div>)}
      <ul className="hero-panel">{SERVICES.map((s, i) => <li key={s.slug}><Link href={`/services/${s.slug}`}><Icon d={ICONS[i]} /><span>{s.title}</span><span aria-hidden className="hero-arrow">→</span></Link></li>)}</ul>
    </section>
  );
}
