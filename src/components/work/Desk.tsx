"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Guard, useOnScreen } from "@/components/characters/Figure";
import { ConceptPreview } from "@/components/site/ConceptPreview";
import { PROJECTS } from "@/data/projects";
import type { AudienceId } from "@/data/audiences";
import { useGfx } from "@/lib/gfx";
import { jumpTo } from "@/lib/scroll";
import { Deck } from "./deck";
import type { Card, Painter } from "./WorkCanvas";

const WorkCanvas = dynamic(() => import("./WorkCanvas"), { ssr: false });
/** Who brings which card. */
const WHO: Record<string, AudienceId> = { "clothing-brand": "fashion", restaurant: "restaurant", college: "college", startup: "startup" };
const CARDS = PROJECTS.filter((p) => WHO[p.slug]), PEOPLE = CARDS.map((p) => WHO[p.slug]), N = CARDS.length;
/** Tall enough to hold the window still while the page scrolls, and how much scrolling one card takes, in screens. The same numbers stand in globals.css. */
const PIN = "(min-height: 560px)", STEP = 0.6;
const Folder = () => <svg viewBox="0 0 34 28" className="h-7 w-[34px] shrink-0" aria-hidden><path d="M2 24V4a2 2 0 0 1 2-2h8l4 5h14a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z" fill="var(--fold, #FFF)" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /><path d="M2 11h30" stroke="currentColor" strokeWidth="2.2" /></svg>;

/**
 * The work, in a small black-and-white browser window. Four characters each bring their own card and drag it away again, one card for each scroll.
 * Without 3D, with reduced motion, or on a very low window, the folders simply fade from card to card.
 */
export function Desk() {
  const pin = useRef<HTMLDivElement>(null), main = useRef<HTMLDivElement>(null), cards = useRef<(HTMLElement | null)[]>([]), painter = useRef<Painter | null>(null), pick = useRef<(k: number) => void>(() => {}), { seen } = useOnScreen(pin, "900px"), env = useGfx();
  const root = useRef<HTMLElement>(null), tabs = useRef<HTMLUListElement>(null), [failed, setFailed] = useState(false), [tall, setTall] = useState(false), live = !!env?.gl && !env.still && !failed && tall;
  useEffect(() => { const mq = matchMedia(PIN), f = () => setTall(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);
  /** Tells the page which card is shown. Written straight into the page, so nothing is rendered again while somebody scrolls. */
  const mark = useCallback((k: number) => {
    const el = root.current, u = tabs.current; if (!el || !u) return; const p = CARDS[k];
    cards.current.forEach((n, i) => { if (!n) return; const on = i === k; n.dataset.on = String(on); n.inert = !on; if (on) n.dataset.guideProject = p.slug; else delete n.dataset.guideProject; });
    u.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === k))); el.querySelector("[data-path]")!.textContent = `abh / work / ${p.slug}`; el.querySelector("[data-said]")!.textContent = `${p.title}, concept ${k + 1} of ${N}`;
    const b = u.children[k] as HTMLElement; if (u.scrollWidth > u.clientWidth) u.scrollTo({ left: b.offsetLeft - u.offsetLeft - (u.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, []);
  const { on } = useOnScreen(pin, "-25%"); useEffect(() => { if (!on || !live) return; const el = document.documentElement; el.dataset.work = ""; return () => { delete el.dataset.work; }; }, [on, live]); // this section has its own characters, so the guide waits outside
  const ready = useCallback((p: Painter) => { painter.current = p; }, []);

  useEffect(() => {
    const el = pin.current, box = main.current, all = cards.current.slice(); if (!live || !el || !box) { pick.current = mark; return; }
    gsap.registerPlugin(ScrollTrigger); const deck = new Deck(N), list: Card[] = CARDS.map(() => ({ on: false, x: 0, y: 0, w: 0, h: 0, py: 0, turn: 0, speed: 0 }));
    let W = 0, H = 0, home = { x: 0, y: 0, w: 0, h: 0 }, space = 0, top = false, py = 0, step = 1, start = 0, turn = 0, swing = 0, shown = -1, last = 0, edge = 0, way = 0, touch = false, busy = false, idle = 0, clock = 0; const was = CARDS.map(() => ({ x: NaN, on: true }));
    const measure = () => { const c = all[0]!, css = getComputedStyle(box); W = box.clientWidth; H = box.clientHeight; home = { x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }; top = css.getPropertyValue("--mode").trim() === "top"; space = parseFloat(css.getPropertyValue("--who")); step = innerHeight * STEP; py = top ? 0 : Math.min(home.h - 40, Math.max(40, H - 12 - 1.1 * Math.min((H - 18) / 2.3, space / 0.8) - home.y)); all.forEach((n) => { n!.style.transformOrigin = `${top ? Math.min(home.w * 0.5, 0.52 * space + 24) : 0}px ${py}px`; }); };
    const at = () => (scrollY - start) / step, show = (k: number) => { if (k !== shown) { shown = k; mark(k); } };
    /** One scroll, one card: a short push moves on to the next card, and only a clear move back returns to the last one. */
    const follow = () => { if (busy) return; const s = at(), d = s - last; last = s; if (Math.abs(d) < 0.0005) return; const dir = Math.sign(d); if (dir !== way) { if (Math.abs(s - edge) * step < 36) return; way = dir; } edge = s; const k = dir > 0 ? Math.max(deck.goal, Math.ceil(s - 0.14)) : Math.min(deck.goal, Math.floor(s + 0.14)); const goal = Math.min(N - 1, Math.max(0, k)); if (goal !== deck.goal) { deck.go(goal); show(goal); } idle = 0; };
    const track = ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", onUpdate: () => { idle = 0; follow(); }, onRefresh: (t) => { start = t.start; measure(); last = edge = at(); const k = Math.min(N - 1, Math.max(0, Math.round(last))); if (k !== deck.goal && !deck.pair) { deck.go(k); deck.jump(); show(k); } } });
    /** The window stands still while the page scrolls, so the scroll position can quietly return to the exact place of a card. */
    const settle = () => { const s = at(); if (s > 0.01 && s < N - 1 && Math.abs(s - deck.goal) > 0.02) { jumpTo(start + deck.goal * step); last = edge = deck.goal; } };
    pick.current = (k) => {
      deck.go(k, true); show(deck.goal); const to = start + deck.goal * step, s = at(); if (s >= -0.001 && s <= N - 1 + 0.36) { jumpTo(to); last = edge = deck.goal; return; }
      busy = true; const y = { v: scrollY }; gsap.to(y, { v: to, duration: 0.5, ease: "sine.inOut", onUpdate: () => jumpTo(y.v), onComplete: () => { busy = false; last = edge = deck.goal; } });
    };
    const frame = (time: number, ms: number) => {
      const r = el.getBoundingClientRect(), dt = Math.min(0.05, ms / 1000);
      clock += dt; idle += dt; if (idle > 0.25 && !touch && !busy) { settle(); idle = -1e3; }
      deck.step(dt, painter.current?.held() ?? 1); const T = W + 24, pull = deck.pull, aim = pull * 0.029; swing += ((aim - turn) * 190 - swing * 19) * dt; turn += swing * dt;
      CARDS.forEach((_, i) => {
        const n = all[i]!, o = deck.place(i), on = Math.abs(o) < 1, x = o * T, c = list[i], w = was[i]; c.speed = on && !Number.isNaN(w.x) && w.on && dt > 0 ? (x - w.x) / dt : 0; c.on = on; c.x = home.x + x; c.y = home.y; c.w = home.w; c.h = home.h; c.py = py; c.turn = on && deck.pair ? turn : on ? turn : 0;
        if (on !== w.on) n.style.visibility = on ? "visible" : "hidden"; if (on) n.style.transform = `translate3d(${x.toFixed(2)}px,0,0) rotate(${c.turn.toFixed(5)}rad)`; w.x = x; w.on = on;
      });
      painter.current?.draw({ t: clock, dt, cards: list, pull, rest: deck.pair || deck.at !== deck.goal || r.top > innerHeight * 0.45 ? -1 : deck.at, calm: deck.calm, top, space, floor: H - 12 });
      if (r.top > innerHeight * 0.45) deck.calm = 0; // the first greeting waits until somebody can see it
    };
    let x0 = 0, y0 = 0; const down = (e: TouchEvent) => { touch = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, up = (e: TouchEvent) => { touch = e.touches.length > 0; idle = 0; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (e.type === "touchend" && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6 && box.contains(e.target as Node)) pick.current(deck.goal - Math.sign(dx)); };
    measure(); addEventListener("touchstart", down, { passive: true }); addEventListener("touchend", up, { passive: true }); addEventListener("touchcancel", up, { passive: true }); let near = false; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting === near) return; near = e.isIntersecting; if (near) gsap.ticker.add(frame); else { gsap.ticker.remove(frame); if (deck.pair || deck.at !== deck.goal) deck.jump(); } el.dataset.near = String(near); }, { rootMargin: "40px" }); io.observe(el); ScrollTrigger.refresh(); const ro = new ResizeObserver(measure); ro.observe(box);
    return () => { io.disconnect(); gsap.ticker.remove(frame); track.kill(); ro.disconnect(); removeEventListener("touchstart", down); removeEventListener("touchend", up); removeEventListener("touchcancel", up); all.forEach((n) => n?.removeAttribute("style")); painter.current = null; requestAnimationFrame(() => ScrollTrigger.refresh()); };
  }, [live, mark]);

  return (
    <section ref={root} id="concepts" data-guide="work" className="desk" aria-labelledby="desk-title">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-end justify-between gap-5"><h2 id="desk-title" className="text-[clamp(2.6rem,6.2vw,5.6rem)] font-extrabold leading-[0.98] tracking-[-0.055em] text-[#0E0E0E]" data-split>One business, one idea.</h2><p className="max-w-[330px] text-[17px] text-[#45443F]" data-reveal>Concept designs we made to show our thinking. They are not client work.</p></div>
      <div ref={pin} className="desk-pin" data-live={live ? "" : undefined}>
        <div className="desk-stage">
          <div className="desk-mini" aria-hidden><p className="desk-bar"><span>• • •</span></p><p className="desk-me">Work</p></div>
          <div className="desk-window">
            <div className="desk-bar"><span data-path>{`abh / work / ${CARDS[0].slug}`}</span><span aria-hidden>• • •</span></div>
            <div className="desk-body">
              <div ref={main} className="desk-main">
                {CARDS.map((p, i) => (
                  <article key={p.slug} ref={(n) => { cards.current[i] = n; }} className="desk-sheet" data-on={i === 0} inert={i !== 0} data-guide-project={i === 0 ? p.slug : undefined}>
                    <Link href={`/work/${p.slug}`} data-flip className="desk-shot"><span data-flip-media><ConceptPreview kind={p.preview} /></span><h3>{p.title}</h3></Link>
                    <p className="desk-line">{p.line}</p>
                    <p className="desk-links"><span>{p.kind === "concept" ? "Concept design" : "Client project"}</span><Link href={`/work/${p.slug}`} className="tap">Open this {p.kind === "concept" ? "concept" : "project"}</Link></p>
                  </article>
                ))}
                {live && seen && <div aria-hidden className="pointer-events-none absolute inset-0 z-[2]"><Guard onFail={() => setFailed(true)}><WorkCanvas who={PEOPLE} low={env!.low} onReady={ready} /></Guard></div>}
              </div>
              <nav className="desk-side" aria-label="Concepts"><p className="desk-tag">Pick a folder</p><ul ref={tabs}>{CARDS.map((x, i) => <li key={x.slug}><button type="button" aria-pressed={i === 0} onClick={() => pick.current(i)} className="desk-folder"><Folder /><span>{x.title}<small>{x.category}</small></span></button></li>)}<li><Link href="/work" className="desk-folder"><Folder /><span>All concepts<small>Open the full list</small></span></Link></li></ul></nav>
            </div>
          </div>
          <p data-said className="sr-only" aria-live="polite">{`${CARDS[0].title}, concept 1 of ${N}`}</p>
          <svg viewBox="0 0 100 90" className="desk-plane" aria-hidden><path d="M96 4L4 40l32 10Z" fill="#0E0E0E" /><path d="M96 4L44 54l28 14Z" fill="#0E0E0E" /><path d="M36 52v30l12-20Z" fill="#0E0E0E" /></svg>
        </div>
      </div>
    </section>
  );
}
