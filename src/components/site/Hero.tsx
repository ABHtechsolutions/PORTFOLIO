"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Guard } from "@/components/characters/Figure";
import { REST, type Look, type Pose } from "@/components/characters/rig";
import type { AudienceId } from "@/data/audiences";
import { useAudience, useGateOpen } from "@/lib/audience";
import { isShoot, useGfx } from "@/lib/gfx";
import { isQuick, linkStage, useStage } from "@/lib/stage";
import { Button } from "./Button";
import type { Act } from "./HeroFigure";

const HeroFigure = dynamic(() => import("./HeroFigure"), { ssr: false });
const SEEN = "abh-hero-seen", LINES = ["Your business", "needs an"];
/** IDEA as a person writes it with a thick marker: one line after the other, with round ends. The last three are the sparks. */
const IDEA = ["M74 62C68 146 67 236 73 338", "M226 72C220 156 219 246 225 330", "M168 74C300 34 482 92 474 206C466 318 326 350 176 332", "M716 64C668 58 616 62 572 74C564 152 563 242 571 326C622 338 676 334 730 322", "M574 200C612 194 650 193 690 196", "M788 340C816 242 846 146 874 60C904 146 936 244 966 340", "M822 246C856 238 890 236 922 239"];
/** When each line begins and how long it takes. globals.css writes them with these numbers, so the word does not wait for a script. */
const INK = [276, 258, 700, 560, 118, 580, 124].reduce<{ at: number; t: number }[]>((l, n) => { const p = l.at(-1); return [...l, { at: p ? p.at + p.t + 0.02 : 1, t: +((n / 2616) * 0.95).toFixed(3) }]; }, []), SPARKS = ["M1030 92L1092 44", "M1052 186L1134 178", "M1034 280L1096 322"];
/** When the word is finished, and the person may wake up. */
const WRITTEN = 2.1, FACE: Partial<Pose> = { prop: 0, near: 1, awake: 1, brow: 0, bow: 0 };
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The visitor's own character at a desk, asleep until the word IDEA has been written. */
export function Hero({ initial }: { initial?: AudienceId }) {
  const who = useAudience(initial), gate = useGateOpen(), env = useGfx(), { guest } = useStage(), id: AudienceId = who?.id ?? "other", root = useRef<HTMLElement>(null), go = useRef<HTMLSpanElement>(null), art = useRef<HTMLDivElement>(null);
  const [pose] = useState<Pose>(() => ({ ...REST, ...FACE, shut: 1, smile: 0 })), [act] = useState<Act>(() => ({ sleep: 1, wave: 0, point: 0, aim: { x: 1, y: 0.2 }, light: 0, down: 0 })), look = useRef<Look>({ x: 0, y: 0 }), tl = useRef<gsap.core.Timeline | null>(null), awake = useRef(false), there = useRef(""), began = useRef(0), [drawn, setDrawn] = useState(""), [calmly, setCalmly] = useState(false);
  const live = !!env?.gl && !env.still, figure = live && (!gate || guest !== ""); // while the colour covers the screen, the person is already being prepared behind it

  /** Awake at once: when coming back to the page. */
  const rest = useCallback(() => { document.documentElement.classList.remove("hero-wait"); tl.current?.kill(); Object.assign(pose, FACE, { shut: 0, smile: 0.6 }); Object.assign(act, { sleep: 0, light: 1 }); awake.current = true; requestAnimationFrame(() => setCalmly(true)); }, [pose, act]);
  /** The laptop lights up, the head comes up, two blinks and a smile. Waits until the word is written and the person is there. */
  const rise = useCallback(() => {
    if (awake.current || !began.current || !there.current || tl.current) return; const wait = Math.max(0.6, WRITTEN - (performance.now() - began.current) / 1000);
    tl.current = gsap.timeline({ delay: wait, onComplete: () => { tl.current = null; document.documentElement.classList.remove("hero-wait"); try { sessionStorage.setItem(SEEN, "1"); } catch { /* plays again next time */ } } })
      .to(act, { light: 1, duration: 0.35, ease: "power2.out" }, 0).to(act, { sleep: 0, duration: 0.85, ease: "power2.inOut" }, 0.15).to(pose, { shut: 0, duration: 0.25, ease: "sine.out" }, 0.62)
      .to(pose, { shut: 1, duration: 0.075, ease: "sine.in", yoyo: true, repeat: 3 }, 1).call(() => { awake.current = true; }, [], 1.05).to(pose, { smile: 0.8, duration: 0.4, ease: "sine.inOut" }, 1.25).to(pose, { brow: 0.8, duration: 0.2, yoyo: true, repeat: 1 }, 1.25);
  }, [act, pose]);
  const play = useCallback((lag: number) => {
    const el = root.current, html = document.documentElement; if (!el) return; tl.current?.kill(); tl.current = null; awake.current = false; requestAnimationFrame(() => setCalmly(false)); Object.assign(pose, FACE, { shut: 1, smile: 0 }); Object.assign(act, { sleep: 1, light: 0, wave: 0, point: 0 });
    // the word may have begun before this script: count from the same moment
    const css = html.classList.contains("hero-wait") && !lag ? Number(el.querySelector(".hero-row > span")?.getAnimations?.()[0]?.currentTime ?? 0) : 0; el.style.setProperty("--lag", `${lag}s`); html.classList.add("hero-wait"); began.current = performance.now() - css + lag * 1000; rise();
  }, [pose, act, rise]);
  useLayoutEffect(() => {
    if (gate) return; const quick = isQuick(); let seen = false; try { seen = sessionStorage.getItem(SEEN) === "1"; } catch { /* plays */ }
    if (still() || (seen && !quick)) rest(); else play(quick ? 0.25 : 0); return () => { tl.current?.kill(); tl.current = null; };
  }, [gate, play, rest]);
  const ready = useCallback(() => { there.current = id; setDrawn(id); if (document.documentElement.dataset.gate) linkStage({ guest: "landed" }); rise(); }, [id, rise]);
  useEffect(() => { if (there.current !== id) there.current = ""; }, [id]);

  // life: eyes on the pointer, a wave, an arm towards the button, and a look down when the page moves on
  const point = useRef(false), wave = useRef(0);
  useEffect(() => {
    const el = root.current; if (!el || gate || !live) return; const fine = matchMedia("(pointer: fine)").matches, aim = { x: 0, y: 0 }; let on = false, clock = 0, high = el.offsetHeight;
    const move = (e: PointerEvent) => { if (e.pointerType === "touch") return; const r = art.current!.getBoundingClientRect(); aim.x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth * 0.42))); aim.y = Math.max(-1, Math.min(1, (r.top + r.height * 0.32 - e.clientY) / (innerHeight * 0.5))); };
    const tick = (_: number, ms: number) => {
      const dt = Math.min(0.05, ms / 1000), k = 1 - Math.exp(-dt / 0.14); clock += dt; act.down = Math.min(1, Math.max(0, scrollY / (high * 0.5))); let x = aim.x, y = aim.y; if (!fine) { x = Math.sin(clock * 0.55) * 0.7 * Math.abs(Math.sin(clock * 0.21)); y = Math.sin(clock * 0.37) * 0.2; }
      const ok = awake.current, p = ok && point.current; if (p && go.current && art.current) { const b = go.current.getBoundingClientRect(), r = art.current.getBoundingClientRect(), dx = b.left + 10 - (r.left + r.width * 0.58), dy = r.top + r.height * 0.44 - (b.top + b.height / 2), d = Math.hypot(dx, dy) || 1; act.aim = { x: dx / d, y: dy / d }; x = act.aim.x * 0.95; y = act.aim.y * 0.6; }
      if (!ok) x = y = 0; if (wave.current > 0) wave.current -= dt; const l = look.current; l.x += (x * (1 - act.down) - l.x) * k; l.y += (y * (1 - act.down) - act.down - l.y) * k; act.point += ((p ? 1 : 0) - act.point) * k; act.wave += ((ok && wave.current > 0 ? 1 : 0) - act.wave) * k;
    };
    const size = () => { high = el.offsetHeight; }, io = new IntersectionObserver(([e]) => { if (e.isIntersecting === on) return; on = e.isIntersecting; if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick); }); io.observe(el);
    addEventListener("resize", size); if (fine) addEventListener("pointermove", move, { passive: true }); return () => { io.disconnect(); gsap.ticker.remove(tick); removeEventListener("resize", size); removeEventListener("pointermove", move); };
  }, [gate, live, act]);
  const hello = () => { if (awake.current && wave.current <= 0) wave.current = 1.7; }, want = (v: boolean) => { point.current = v; };

  return (
    <section ref={root} data-guide="hero" className="hero">
      <div className="hero-words">
        <h1 className="hero-title">
          <span className="sr-only">Your business needs an idea</span>
          {LINES.map((l, i) => <span key={l} aria-hidden className="hero-row" style={{ "--i": i } as React.CSSProperties}><span>{l}</span></span>)}
          <svg aria-hidden viewBox="30 20 1120 350" className="hero-idea" fill="none" stroke="var(--accent)" strokeWidth="60" strokeLinecap="round" strokeLinejoin="round">
            {IDEA.map((d, i) => <path key={d} d={d} pathLength={1} className="hero-ink" style={{ "--at": `${INK[i].at.toFixed(3)}s`, "--t": `${INK[i].t}s` } as React.CSSProperties} />)}
            {SPARKS.map((d, i) => <path key={d} d={d} pathLength={1} strokeWidth="26" className="hero-ink" style={{ "--at": `${2.02 + i * 0.05}s`, "--t": ".16s" } as React.CSSProperties} />)}
          </svg>
        </h1>
        <p className="hero-line">Concept-based websites, designed around your business.</p>
        <div className="hero-go"><span ref={go} onPointerEnter={() => want(true)} onPointerLeave={() => want(false)} onFocus={() => want(true)} onBlur={() => want(false)}><Button href="/contact" className="min-h-12">Tell us your idea</Button></span><Button href="/work" variant="outline" className="min-h-12">See our work</Button></div>
      </div>
      <div ref={art} className="hero-art" onPointerEnter={(e) => { if (e.pointerType === "mouse") hello(); }} onPointerDown={hello}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a ready-made picture for devices without 3D, with reduced motion, and until the 3D one is there */}
        {env && !gate && (!live || (calmly && drawn !== id)) && <img src={`/characters/desk/${id}.webp`} alt="" className="hero-still" />}
        {figure && <Guard><HeroFigure key={id} id={id} pose={pose} look={look} act={act} low={env!.low} still={isShoot()} onReady={ready} /></Guard>}
      </div>
    </section>
  );
}
