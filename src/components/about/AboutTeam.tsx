"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Button } from "@/components/site/Button";
import { TEAM } from "@/data/team";

const HEADING = ["Zero templates.", "Too many ideas."];
const CARDS = [
  { id: "a", tone: "black", big: "0 templates", small: "Copy and paste is for homework." },
  { id: "b", tone: "white", big: "1 idea", small: "Behind every website. The rest stay on the whiteboard." },
  { id: "c", tone: "white", big: "7 steps", small: "From listening to support. Snacks in between." },
  { id: "d", tone: "black", big: "3 things we build", small: "Business websites, online stores and web applications." },
] as const;
const PEOPLE = [
  { alt: "Team member with curly hair and round glasses, explaining something", name: "Person on the left", line: "Hear me out. What if it had wheels?" },
  { alt: "Team member in a black shirt, arms crossed and laughing", name: "Person in the middle", line: "We already said no to the wheels." },
  { alt: "Team member with long hair and a laptop, laughing", name: "Person on the right", line: "I wrote the wheels down anyway." },
];

/** Second section of the home page: five cards on the visitor's colour, with the three of us in the middle one. */
export function AboutTeam() {
  const root = useRef<HTMLElement>(null), quiet = useRef(0), [who, setWho] = useState(-1);
  const show = useCallback((i: number) => { clearTimeout(quiet.current); setWho(i); }, []), hide = useCallback(() => { clearTimeout(quiet.current); quiet.current = window.setTimeout(() => setWho(-1), 160); }, []);
  const tap = useCallback((i: number) => { show(i); quiet.current = window.setTimeout(() => setWho(-1), 3200); }, [show]);

  // arriving: the cards pop out of the middle, then the people come up one after the other
  useEffect(() => {
    const el = root.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight * 0.5) return () => clearTimeout(quiet.current);
    const q = gsap.utils.selector(el), box = q(".crew-cards")[0], pop = q("[data-pop]");
    const tl = gsap.timeline({ paused: true });
    tl.from(q("[data-line]"), { yPercent: 105, duration: 0.7, ease: "power4.out", stagger: 0.1 }, 0)
      .from(pop, { x: (_, n: HTMLElement) => (box.clientWidth / 2 - n.offsetLeft - n.offsetWidth / 2) * 0.7, y: (_, n: HTMLElement) => (box.clientHeight / 2 - n.offsetTop - n.offsetHeight / 2) * 0.7, scale: 0.4, autoAlpha: 0, duration: 0.75, ease: "back.out(1.5)", stagger: 0.07 }, 0.2)
      .from(q("[data-rise]"), { yPercent: 104, duration: 0.8, ease: "back.out(1.25)", stagger: 0.16, clearProps: "transform" }, 0.75);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tl.play(); io.disconnect(); } }, { rootMargin: "0px 0px -28% 0px" }); io.observe(el);
    return () => { io.disconnect(); tl.revert(); clearTimeout(quiet.current); };
  }, []);

  return (
    <section ref={root} id="about-us" className="crew" data-guide-off aria-labelledby="crew-title">
      <h2 id="crew-title" className="crew-title">{HEADING.map((l) => <span key={l}><span data-line>{l} </span></span>)}</h2>
      <div className="crew-cards">
        <div data-pop className="crew-card crew-team">
          <div className="crew-photo" style={{ aspectRatio: `${TEAM.w} / ${TEAM.h}` }}>
            {TEAM.people.map((p, i) => (
              <button key={p.src} type="button" className="crew-person" data-up={who === i} aria-label={`${PEOPLE[i].name}: hear what they say`} onClick={() => tap(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") show(i); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") hide(); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) show(i); }} onBlur={hide}
                style={{ left: `${(p.x / TEAM.w) * 100}%`, top: `${(p.y / TEAM.h) * 100}%`, width: `${(p.w / TEAM.w) * 100}%`, height: `${100 - (p.y / TEAM.h) * 100}%` }}>
                <span data-rise>
                  {/* eslint-disable-next-line @next/next/no-img-element -- already compressed cut-outs with exact sizes */}
                  <img src={p.src} alt={PEOPLE[i].alt} width={p.w} height={p.h} loading="lazy" decoding="async" draggable={false} />
                </span>
              </button>
            ))}
          </div>
          <p role="status" className="crew-says" data-who={who} data-on={who >= 0}>{who >= 0 && PEOPLE[who].line}</p>
        </div>
        {CARDS.map((c) => <div key={c.id} data-pop className={`crew-card crew-${c.id} crew-${c.tone}`}><p className="crew-big">{c.big}</p><p className="crew-small">{c.small}</p></div>)}
        <div data-pop className="crew-card crew-wide crew-black"><p>We&rsquo;re ABH Tech Solutions. We listen first, design second and argue about fonts forever.</p><Button href="/contact" className="min-h-12 shrink-0">Tell us your idea</Button></div>
      </div>
    </section>
  );
}
