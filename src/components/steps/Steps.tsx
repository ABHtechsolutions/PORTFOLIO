"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { getCharacter } from "@/components/characters/config";
import { Guard, useOnScreen } from "@/components/characters/Figure";
import { Button } from "@/components/site/Button";
import { STEPS } from "@/data/steps";
import { useAudience } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import type { Painter } from "./StepsCanvas";
import { TOTAL, viewAt, viewOf } from "./timeline";

const StepsCanvas = dynamic(() => import("./StepsCanvas"), { ssr: false });
const DARK = ["#26242E", "#22262E", "#2A2429", "#212923"] as const, TITLE = ["One idea.", "Four steps.", "Your website."];
/** Large enough to hold the whole stage still while the page scrolls. The same rule stands in globals.css. */
const PIN = "(min-width: 700px) and (min-height: 600px)";

/**
 * Third section of the home page: one idea becomes a website in four steps.
 * Without 3D, or with reduced motion, it is a still page with every card lit. Otherwise the scroll position drives everything.
 */
export function Steps() {
  const box = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), painter = useRef<Painter | null>(null), { on, seen } = useOnScreen(box, "400px"), who = useAudience(), env = useGfx();
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), c = who ? getCharacter(who.id) : null, accent = who?.accent ?? "#2F55E8", tone = useRef(accent), live = !!env?.gl && !env.still && !failed;
  useEffect(() => { tone.current = accent; }, [accent]);
  useEffect(() => { if (!on) return; const el = document.documentElement; el.dataset.steps = ""; return () => { delete el.dataset.steps; }; }, [on]); // this section has its own walking character
  const onReady = useCallback((p: Painter) => { painter.current = p; setReady(true); }, []);

  useEffect(() => {
    const el = box.current, st = stage.current; if (!live || !el || !st) return; gsap.registerPlugin(ScrollTrigger);
    const one = <T extends HTMLElement>(q: string) => st.querySelector<T>(q)!, many = (q: string) => [...st.querySelectorAll<HTMLElement>(q)], mq = matchMedia(PIN), night = one(".steps-night"), intro = one(".steps-light"), text = one("[data-intro]"), list = one(".steps-cards"), cards = many(".step-card"), dots = many(".steps-line b"), fill = one(".steps-line i"), go = one("[data-go]"), foot = one(".steps-walk"), words = many("[data-rise]"), root = document.documentElement;
    let goal = 0, s = 0, first = true, popped = 0, tilt = { x: 0, y: 0 }, aim = { x: 0, y: 0 }, slow = 0, frames = 0, spent = 0, drops = 0; const was = new Map<string, string>();
    const css = (n: HTMLElement, k: string, name: string, v: string) => { const id = k + name; if (was.get(id) === v) return; was.set(id, v); n.style.setProperty(name, v); }, num = (v: number) => v.toFixed(3);
    const track = ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", onUpdate: (t) => { goal = t.progress * TOTAL; }, onRefresh: (t) => { goal = t.progress * TOTAL; } });
    const hidden = el.getBoundingClientRect().top > innerHeight * 0.6; if (hidden) gsap.set(words, { yPercent: 118 }); else popped = -9;
    const frame = (time: number, ms: number) => {
      const pin = mq.matches, dt = Math.min(0.05, ms / 1000), rect = el.getBoundingClientRect(), vh = innerHeight;
      if (!popped && rect.top < vh * 0.55) { popped = time; gsap.to(words, { yPercent: 0, duration: 0.85, ease: "power3.out", stagger: 0.08 }); }
      s = first ? goal : s + (goal - s) * (1 - Math.exp(-dt / 0.085)); first = false; tilt = { x: tilt.x + (aim.x - tilt.x) * 0.08, y: tilt.y + (aim.y - tilt.y) * 0.08 };
      const at = (n: HTMLElement) => { const r = n.getBoundingClientRect(); return { top: r.top, height: r.height }; }, v = pin ? viewAt(s) : viewOf(vh, at(intro), cards.map(at), at(foot));
      css(night, "n", "opacity", num(v.night)); css(text, "x", "opacity", num(1 - v.away)); css(text, "x", "transform", pin ? `translateY(${(-70 * v.away).toFixed(1)}px)` : "none"); css(list, "l", "opacity", num(v.cards)); css(list, "l", "transform", v.cards < 1 ? `translateY(${((1 - v.cards) * 70).toFixed(1)}px)` : "none"); css(foot, "f", "opacity", num(v.cards));
      cards.forEach((n, i) => { css(n, `c${i}`, "--f", num(v.focus[i])); css(n, `c${i}`, "--g", num(v.focus[i] * (1 - v.all))); css(n, `c${i}`, "--link", num(v.fly[i + 1] ?? 0)); const lit = String(v.focus[i] > 0.5); if (n.dataset.on !== lit) { n.dataset.on = lit; if (lit === "true" && !v.all) n.setAttribute("aria-current", "step"); else n.removeAttribute("aria-current"); } });
      css(fill, "i", "transform", `scaleX(${num(Math.max(0, 0.125 * Math.min(1, v.walk + 1) + 0.25 * Math.max(0, v.walk)) + 0.125 * v.go)})`); dots.forEach((n, i) => { const lit = String(v.walk > i - 0.12); if (n.dataset.on !== lit) n.dataset.on = lit; }); css(go, "g", "opacity", num(v.go)); css(go, "g", "transform", `translateY(${((1 - v.go) * 14).toFixed(1)}px)`); css(go, "g", "pointer-events", v.go > 0.5 ? "auto" : "none");
      const dim = v.night > 0.5 && rect.top < vh * 0.5; if ((root.dataset.night !== undefined) !== dim) { if (dim) root.dataset.night = ""; else delete root.dataset.night; }
      const p = painter.current; if (!p) return; p.draw({ view: v, t: time, dt, pop: popped ? time - popped : 0, tilt, accent: tone.current, pin });
      frames++; spent += ms; if (frames === 50) { slow = spent / 50; frames = spent = 0; if (slow > 23 && slow < 200 && drops < 3) { drops++; p.slower(); } } // a slow computer draws fewer pixels
    };
    const point = (e: PointerEvent) => { if (e.pointerType === "mouse") aim = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 }; };
    const inside = (e: FocusEvent) => { if (mq.matches && (e.target as HTMLElement).closest("[data-go]") && s < TOTAL - 0.3) window.scrollTo({ top: el.offsetTop + el.offsetHeight - innerHeight }); }; // keyboard: the button is shown at the end of the scene
    addEventListener("pointermove", point, { passive: true }); st.addEventListener("focusin", inside); let near = false; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting === near) return; near = e.isIntersecting; first = true; if (near) gsap.ticker.add(frame); else { gsap.ticker.remove(frame); delete root.dataset.night; } }, { rootMargin: "80px" }); io.observe(el); ScrollTrigger.refresh();
    return () => { io.disconnect(); gsap.ticker.remove(frame); track.kill(); removeEventListener("pointermove", point); st.removeEventListener("focusin", inside); gsap.killTweensOf(words); gsap.set(words, { clearProps: "transform" }); for (const n of [night, text, list, foot, fill, go, ...cards]) n.removeAttribute("style"); cards.forEach((n, i) => n.style.setProperty("--card", DARK[i])); delete root.dataset.night; painter.current = null; requestAnimationFrame(() => ScrollTrigger.refresh()); };
  }, [live]);

  const still = (name: string) => !(live && ready) && (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/steps/${name}.webp`} alt="" width={560} height={560} loading="lazy" decoding="async" className="h-full w-full object-contain" />
  );
  return (
    <section ref={box} data-guide="idea" id="steps" data-live={live ? "" : undefined} className="steps relative isolate" aria-labelledby="steps-title">
      <div ref={stage} className="steps-stage">
        <div aria-hidden className="steps-night dots" />
        <div className="steps-light dots relative flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
          {STEPS.map((s) => <div key={s.tile} aria-hidden data-slot={s.tile} className={`tile tile-${s.tile}`}>{still(s.tile)}</div>)}
          <div data-intro className="relative z-[2]">
            <h2 id="steps-title" className="text-[clamp(2.7rem,8.1vw,8.2rem)] font-extrabold leading-[0.96] tracking-[-0.055em] text-[#111111]"><span className="sr-only">{TITLE.join(" ")}</span>{TITLE.map((l) => <span key={l} aria-hidden className="block">{l.split(" ").map((w, i) => <span key={w} className="-mb-[.18em] inline-block overflow-hidden px-[.06em] pb-[.18em] align-top"><span data-rise className="inline-block">{w}{i === 0 ? "\u00A0" : ""}</span></span>)}</span>)}</h2>
            <p className="mt-6 text-lg text-[#55534E] md:mt-8 md:text-xl">Scroll to watch it come to life.</p>
          </div>
        </div>
        <div className="steps-dark dots relative">
          <ol className="steps-cards">
            {STEPS.map((s, i) => (
              <li key={s.id} className="step-card" data-on={!live} style={{ "--card": DARK[i] } as React.CSSProperties}>
                <div aria-hidden data-slot={s.id} className="step-scene">{still(s.id)}</div>
                <div className="step-text"><h3>{s.title}</h3><p>{s.line}</p></div>
              </li>
            ))}
          </ol>
          <div className="steps-walk">
            <div aria-hidden className="steps-line"><i />{STEPS.map((s) => <b key={s.id} data-on={!live} />)}</div>
            <div aria-hidden data-guide-spot className="steps-guide">
              {c && !(live && ready) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.still} alt="" loading="lazy" decoding="async" className="h-full w-auto" />
              )}
            </div>
            <div data-go className="steps-go"><Button href="/contact" className="min-h-12">Start with your idea</Button></div>
          </div>
        </div>
        {live && seen && <div aria-hidden className={`pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300 ${ready ? "" : "opacity-0"}`}><Guard onFail={() => setFailed(true)}><StepsCanvas stage={stage} dark={DARK} low={env!.low} who={who?.id ?? null} onReady={onReady} /></Guard></div>}
      </div>
    </section>
  );
}
