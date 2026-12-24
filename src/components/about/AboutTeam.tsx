"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Button } from "@/components/site/Button";
import { TEAM } from "@/data/team";

const HEADING = ["Zero templates.", "Too many ideas."];
/** The three people of public/about-team.png with their cards: what they say to each other, and what they say to the visitor. */
const DUOS = [
  { title: "What we do", text: "Business websites, online stores and web applications.", href: "/services", alt: "Team member with curly hair and round glasses, explaining something", talk: "We could just use a template...", line: "Need one? Need all three?" },
  { title: "How we think", text: "No templates. We find the one idea that fits your business and build around it.", href: "/about", alt: "Team member in a black shirt, arms crossed and laughing", talk: "Say that again. Slowly.", line: "My arms uncross for good ideas." },
  { title: "How it goes", text: "Seven clear steps. You see the concept before we build.", href: "/process", alt: "Team member with long hair and a laptop, laughing", talk: "He's kidding! Please be kidding.", line: "Step one is just a chat." },
];
const PAUSE = 8000, wide = "(min-width: 900px)", calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Second section of the home page: three people, each on their own card, on the visitor's colour. */
export function AboutTeam() {
  const root = useRef<HTMLElement>(null), quiet = useRef(0), busy = useRef(false), [who, setWho] = useState(-1), [talk, setTalk] = useState(-1);
  const show = useCallback((i: number) => { clearTimeout(quiet.current); busy.current = true; setTalk(-1); setWho(i); }, []), hide = useCallback((after = 160) => { clearTimeout(quiet.current); quiet.current = window.setTimeout(() => { busy.current = false; setWho(-1); }, after); }, []);

  // arriving, once: the heading locks together, the cards come up, and everybody lands on their own
  useEffect(() => {
    const el = root.current; if (!el || calm()) return; gsap.registerPlugin(ScrollTrigger, SplitText); const big = matchMedia(wide).matches, late = el.getBoundingClientRect().top > innerHeight * 0.5, undo: (() => void)[] = [], duos = gsap.utils.toArray<HTMLElement>(".duo", el), one = (e: Element, s: string) => e.querySelector(s)!;
    const watch = (target: Element, tl: gsap.core.Timeline, margin: string) => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tl.play(); io.disconnect(); } }, { rootMargin: margin }); io.observe(target); undo.push(() => { io.disconnect(); tl.revert(); }); };
    const land = (tl: gsap.core.Timeline, d: Element, at: number) => {
      const split = SplitText.create(d.querySelectorAll(".duo-card > *"), { type: "lines", mask: "lines", aria: "none" }); undo.push(() => split.revert());
      tl.from(one(d, ".duo-rise"), { y: 260, autoAlpha: 0, duration: 0.55, ease: "power3.out" }, at).from(one(d, ".duo-man"), { yPercent: 104, duration: 0.34, ease: "power3.out" }, at + 0.42).to(one(d, ".duo-man"), { y: -22, duration: 0.1, ease: "power1.out" }, at + 0.74).to(one(d, ".duo-man"), { y: 0, duration: 0.13, ease: "power2.in" })
        .to(one(d, ".duo-dip"), { y: 11, duration: 0.09, ease: "power2.out" }, at + 0.97).to(one(d, ".duo-dip"), { y: 0, duration: 0.5, ease: "elastic.out(1, .45)" }).from(split.lines, { yPercent: 105, duration: 0.4, ease: "power3.out", stagger: 0.05 }, at + 0.95);
    };
    if (late) {
      const lines = el.querySelectorAll("[data-line]"), head = gsap.timeline({ paused: true }); head.from(lines, { x: (i) => (i ? 1 : -1) * innerWidth, duration: 0.6, ease: "power4.out" }, 0).to(lines, { x: (i) => (i ? -7 : 7), duration: 0.07, ease: "power1.out" }, 0.56).to(lines, { x: 0, duration: 0.3, ease: "back.out(3)" });
      if (big) { duos.forEach((d, i) => land(head, d, 0.3 + i * 0.13)); head.from(one(el, ".duo-go"), { autoAlpha: 0, y: 14, duration: 0.35 }, 1.7); } else duos.forEach((d) => { const tl = gsap.timeline({ paused: true }); land(tl, d, 0); watch(d, tl, "0px 0px -38% 0px"); });
      watch(el, head, "0px 0px -30% 0px");
    }
    // leaving: the people drop behind their cards, the cards close up into one line, and the line runs on into the next section
    const thread = one(el, ".duo-thread");
    if (big) {
      const row = one(el, ".duos") as HTMLElement, gap = 20, out = gsap.timeline({ scrollTrigger: { trigger: el, start: "top -26%", end: "bottom 8%", scrub: 0.3, invalidateOnRefresh: true } });
      out.to(el.querySelectorAll(".duo-drop"), { yPercent: 103, duration: 0.34, ease: "power2.in", stagger: 0.05 }, 0).to(el.querySelectorAll(".duo-card > *"), { opacity: 0, duration: 0.14 }, 0.36).to(el.querySelectorAll(".duo-rise"), { scaleY: 0.035, transformOrigin: "50% 100%", duration: 0.24, ease: "power2.inOut" }, 0.42).to(duos, { x: (i) => (1 - i) * gap, duration: 0.24, ease: "power2.inOut" }, 0.42)
        .to(row, { scaleX: 0.004, duration: 0.2, ease: "power2.in" }, 0.68).to(one(el, ".duo-go"), { opacity: 0, duration: 0.1 }, 0.6).to(thread, { scaleY: 1, duration: 0.2, ease: "none" }, 0.8);
      undo.push(() => { out.scrollTrigger?.kill(); out.revert(); });
    } else {
      duos.forEach((d) => { const t = gsap.to(one(d, ".duo-drop"), { yPercent: 103, ease: "power1.in", scrollTrigger: { trigger: one(d, ".duo-card"), start: "top 38%", end: "top 8%", scrub: 0.3 } }); undo.push(() => { t.scrollTrigger?.kill(); t.revert(); }); });
      const t = gsap.to(thread, { scaleY: 1, ease: "none", scrollTrigger: { trigger: el, start: "bottom 78%", end: "bottom 30%", scrub: 0.3 } }); undo.push(() => { t.scrollTrigger?.kill(); t.revert(); });
    }
    return () => undo.reverse().forEach((f) => f());
  }, []);

  // they talk to each other, one after the other, and then leave eight seconds of quiet; everybody shifts a little with the pointer
  useEffect(() => {
    const el = root.current; if (!el || calm()) return; let timer = 0, step = 0, on = false;
    const next = () => { if (busy.current) { step = 0; timer = window.setTimeout(next, 2500); return; } setTalk(step < 3 ? step : -1); timer = window.setTimeout(next, step < 3 ? 2700 : PAUSE); step = (step + 1) % 4; };
    const near = [...el.querySelectorAll(".duo-near")].map((e, i) => ({ to: gsap.quickTo(e, "x", { duration: 0.7, ease: "power3.out" }), d: [9, 15, 6][i] })), move = (e: PointerEvent) => { if (e.pointerType !== "touch") near.forEach((n) => n.to((e.clientX / innerWidth - 0.5) * -2 * n.d)); };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting === on) return; on = e.isIntersecting; clearTimeout(timer); if (on) { step = 0; timer = window.setTimeout(next, 2600); } else setTalk(-1); }, { rootMargin: "-32% 0px -32% 0px" }); io.observe(el); el.addEventListener("pointermove", move);
    return () => { clearTimeout(timer); clearTimeout(quiet.current); io.disconnect(); el.removeEventListener("pointermove", move); };
  }, []);

  const feel = (i: number) => ({ onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === "mouse") show(i); }, onPointerLeave: (e: React.PointerEvent) => { if (e.pointerType === "mouse") hide(); }, onFocus: (e: React.FocusEvent) => { if (e.currentTarget.matches(":focus-visible")) show(i); }, onBlur: () => hide() });
  return (
    <section ref={root} id="about-us" className="crew" data-guide-off aria-labelledby="crew-title">
      <h2 id="crew-title" className="crew-title">{HEADING.map((l) => <span key={l}><span data-line>{l} </span></span>)}</h2>
      <ul className="duos" data-who={who}>
        {DUOS.map((d, i) => { const p = TEAM.people[i]; return (
          <li key={d.title} className="duo"><div className="duo-dip"><div className="duo-lift" data-up={who === i}>
            <div className="duo-stand">
              <div className="duo-drop h-full"><div className="duo-near h-full"><button type="button" className="duo-man" style={{ height: `${(p.h / TEAM.h) * 100}%` }} aria-label="Hear what this person says" onClick={() => { show(i); hide(3200); }} {...feel(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already compressed cut-outs with exact sizes */}
                <img src={p.src} alt={d.alt} width={p.w} height={p.h} loading="lazy" decoding="async" draggable={false} /></button></div></div>
            </div>
            <p role="status" className="duo-says" data-on={who === i || (who < 0 && talk === i)} aria-hidden={who !== i}>{who === i ? d.line : d.talk}</p>
            <div className="duo-rise"><Link href={d.href} className="duo-card" onPointerDown={(e) => { if (e.pointerType !== "mouse") { show(i); hide(3200); } }} {...feel(i)}><b>{d.title}</b><span>{d.text}</span></Link></div>
          </div></div></li>); })}
      </ul>
      <div className="duo-go"><Button href="/contact" className="min-h-[52px] !bg-[#111111] !text-white">Tell us your idea</Button></div>
      <span aria-hidden className="duo-thread" />
    </section>
  );
}
