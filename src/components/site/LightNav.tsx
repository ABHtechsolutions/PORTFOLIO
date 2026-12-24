"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Guard } from "@/components/characters/Figure";
import { MENU, SITE } from "@/data/site";
import { useAudience, useGateOpen } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import { inkFor } from "@/lib/ink";
import { CLICK, Lamp } from "@/lib/lamp";
import { holdPage, jumpTo, justJumped } from "@/lib/scroll";
import { chooseAgain } from "@/lib/stage";

const LightGuide = dynamic(() => import("./LightGuide"), { ssr: false });
const here = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/for/") : path === href || path.startsWith(href + "/"));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** "Pull the light": a logo, a chat link and a bulb on a cord. Pulling the bulb turns the page dark and the menu appears in its light. */
export function LightNav() {
  const path = usePathname(), router = useRouter(), who = useAudience(), gate = useGateOpen(), env = useGfx(), current = MENU.findIndex((m) => here(path, m.href)), id = who?.id ?? "other";
  const [openAt, setOpenAt] = useState<string | null>(null), open = openAt === path && !gate; // a new page always starts with the light off
  const [used, setUsed] = useState(false), [hover, setHover] = useState(-1), [angle, setAngle] = useState(0.6), [real, setReal] = useState("");
  const top = useRef<HTMLElement>(null), logo = useRef<HTMLAnchorElement>(null), talk = useRef<HTMLAnchorElement>(null), button = useRef<HTMLButtonElement>(null), swing = useRef<HTMLSpanElement>(null), body = useRef<HTMLSpanElement>(null), cord = useRef<SVGLineElement>(null), glass = useRef<SVGPathElement>(null), glow = useRef<HTMLSpanElement>(null), panel = useRef<HTMLDivElement>(null), burst = useRef<HTMLDivElement>(null), figure = useRef<HTMLDivElement>(null), pool = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLAnchorElement | null)[]>([]), lamp = useRef<Lamp | null>(null), before = useRef(path), going = useRef<ReturnType<typeof setTimeout> | null>(null), hold = useRef<{ x: number; y: number; moved: boolean; on: boolean }>({ x: 0, y: 0, moved: false, on: false }), away = useRef(false);
  const lit = hover >= 0 ? hover : Math.max(0, current);

  useLayoutEffect(() => { const l = new Lamp({ button: button.current!, swing: swing.current!, body: body.current!, cord: cord.current!, glass: glass.current!, glow: glow.current!, panel: panel.current! }, calm()); lamp.current = l; const f = () => l.measure(); addEventListener("resize", f); void document.fonts.ready.then(f); return () => { removeEventListener("resize", f); l.stop(); lamp.current = null; }; }, []);

  // ---------- over the page: up and away while reading on, back down as soon as the page moves up; black or white, whatever can be read ----------
  const show = useCallback((up: boolean) => { if (away.current === up) return; away.current = up; if (top.current) top.current.dataset.away = String(up); lamp.current?.lift(up); }, []);
  useEffect(() => {
    let last = scrollY, sum = 0, due = 0, late = 0; const el = top.current!, skip = (e: Element) => el.contains(e) || !!e.closest(".cursor,[data-guide-root],.light,.light-burst,.hover-field");
    const ink = () => { due = 0; if (document.hidden || document.documentElement.dataset.gate) return; for (const n of [logo.current, talk.current, button.current]) { if (!n) continue; const r = n.getBoundingClientRect(), v = r.bottom < 6 ? null : inkFor(r, skip); if (v && n.dataset.ink !== v) n.dataset.ink = v; } }, ask = () => { if (!due) due = window.setTimeout(ink, 70); clearTimeout(late); late = window.setTimeout(ink, 650); }; // and once more when everything has settled
    const f = () => { ask(); const y = scrollY, d = y - last; last = y; if (document.documentElement.dataset.menu !== undefined) return; if (y < 60) { show(false); sum = 0; return; } if (justJumped()) return; sum = Math.sign(d) === Math.sign(sum) ? sum + d : d; if (sum > 14) show(true); else if (sum < -14) show(false); };
    const focus = () => show(false); f(); const seen = new MutationObserver(ask); seen.observe(document.documentElement, { attributes: true }); addEventListener("scroll", f, { passive: true }); addEventListener("resize", ask); el.addEventListener("focusin", focus); return () => { clearTimeout(due); clearTimeout(late); seen.disconnect(); removeEventListener("scroll", f); removeEventListener("resize", ask); el.removeEventListener("focusin", focus); };
  }, [path, show, gate]);
  useEffect(() => { const l = lamp.current; if (gate || !l) return; if (away.current) return; l.push(40); }, [gate]);

  // ---------- open and closed ----------
  useEffect(() => {
    const l = lamp.current, el = document.documentElement, moved = before.current !== path; before.current = path; if (!l) return;
    if (!open) {
      if (!moved) { l.set(false); return; } l.home(); away.current = false; if (top.current) top.current.dataset.away = "false";
      if (going.current) { clearTimeout(going.current); going.current = null; jumpTo(0); const b = burst.current; requestAnimationFrame(() => requestAnimationFrame(() => gsap.to(b, { opacity: 0, duration: calm() ? 0.2 : 0.5, ease: "sine.inOut", onComplete: () => { gsap.set(b, { visibility: "hidden" }); } }))); } // the new page is there: the light clears
      return;
    }
    const gap = innerWidth - el.clientWidth; el.style.overflow = "hidden"; if (gap) document.body.style.paddingRight = `${gap}px`; el.dataset.menu = ""; holdPage(true); l.set(true);
    const out = [document.getElementById("main"), document.querySelector<HTMLElement>("[data-site] > footer"), document.querySelector<HTMLElement>("[data-guide-root]"), logo.current, talk.current].filter((n) => !!n); out.forEach((n) => { n.inert = true; });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); if (!going.current) { setOpenAt(null); button.current?.focus(); } return; }
      if (e.key !== "Tab") return; const all = [button.current!, ...panel.current!.querySelectorAll<HTMLElement>("a,button")], at = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); delete el.dataset.menu; el.style.overflow = ""; document.body.style.paddingRight = ""; if (!el.dataset.gate) holdPage(false); out.forEach((n) => { n.inert = false; }); };
  }, [open, path]);
  const toggle = useCallback(() => { if (going.current) return; setUsed(true); setHover(-1); setOpenAt((v) => (v === path ? null : path)); lamp.current?.free(); }, [path]);

  // ---------- the light goes to a word: the pool behind it, and the character's arm and eyes ----------
  useEffect(() => {
    if (!open) return;
    const place = () => { const w = words.current[lit], p = pool.current, g = figure.current; if (!w || !p || !g) return; gsap.to(p, { x: w.offsetLeft + w.offsetWidth / 2, y: w.offsetTop + w.offsetHeight / 2, scaleX: w.offsetWidth / 400, scaleY: w.offsetHeight / 110, duration: calm() ? 0 : 0.3, ease: "power3.out", overwrite: "auto" });
      const r = w.getBoundingClientRect(), f = g.getBoundingClientRect(), u = f.height / 2.4, sx = f.left + 0.75 * u, sy = f.bottom - 0.98 * u, tx = r.left > sx ? r.left : Math.max(sx + r.height * 0.4, (sx + r.right) / 2); setAngle(Math.atan2(sy - (r.top + r.height / 2), tx - sx)); };
    const a = requestAnimationFrame(place); addEventListener("resize", place); return () => { cancelAnimationFrame(a); removeEventListener("resize", place); };
  }, [open, lit, used]);
  const follow = (e: React.PointerEvent) => {
    lamp.current?.aim((e.clientX / innerWidth) * 2 - 1); const first = words.current[0]?.getBoundingClientRect(), last = words.current[MENU.length - 1]?.getBoundingClientRect(); if (!first || !last || e.clientY < first.top || e.clientY > last.bottom) return;
    setHover(Math.max(0, Math.min(MENU.length - 1, Math.floor(((e.clientY - first.top) / (last.bottom - first.top)) * MENU.length))));
  };

  // ---------- choosing a page: the light grows out of the word until it is all there is ----------
  const choose = (e: React.MouseEvent, i: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); if (going.current) return; const { href } = MENU[i]; if (path === href) { setOpenAt(null); button.current?.focus(); return; }
    setHover(i); going.current = setTimeout(() => location.assign(href), 7000); const b = burst.current!, r = words.current[i]!.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), go = () => router.push(href);
    if (calm()) gsap.fromTo(b, { visibility: "visible", opacity: 0, x: innerWidth / 2, y: innerHeight / 2, scale: far / 25 }, { opacity: 1, duration: 0.2, onComplete: go });
    else gsap.fromTo(b, { visibility: "visible", opacity: 1, x, y, scale: 0.2 }, { scale: far / 27, duration: 0.6, ease: "power2.in", onComplete: go }); // 50px of the 100px circle's radius, solid up to 60%
  };

  // ---------- the bulb in the hand ----------
  const down = (e: React.PointerEvent<HTMLButtonElement>) => { if (e.button) return; hold.current = { x: e.clientX, y: e.clientY, moved: false, on: true }; e.currentTarget.setPointerCapture(e.pointerId); };
  const drag = (e: React.PointerEvent) => { const h = hold.current; if (!h.on) return; const dx = e.clientX - h.x, dy = e.clientY - h.y; if (Math.hypot(dx, dy) > 7) h.moved = true; if (!h.moved) return; if (dy >= CLICK) { h.on = false; toggle(); } else lamp.current?.drag(dx, dy); };
  const release = () => { if (!hold.current.on) return; hold.current.on = false; if (hold.current.moved) lamp.current?.free(); };

  return (
    <>
      <header ref={top} className="top" data-away="false" data-open={open}>
        <Link ref={logo} href="/" aria-label="ABH Tech Solutions, home" data-ink="dark" className="top-logo"><b>ABH</b> <span>Tech Solutions</span></Link>
        <a ref={talk} href={SITE.chatHref} target="_blank" rel="noopener noreferrer" aria-label="Talk to ABH on WhatsApp (opens in a new tab)" data-ink="dark" className="top-talk">Talk to ABH</a>
        <button ref={button} type="button" data-ink="dark" className="lamp" aria-expanded={open} aria-controls="site-menu" aria-label={open ? "Close menu" : "Open menu"} onPointerDown={down} onPointerMove={drag} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") lamp.current?.hint(true); }} onPointerLeave={() => lamp.current?.hint(false)} onDragStart={(e) => e.preventDefault()} onClick={(e) => { if (e.detail && hold.current.moved) return; toggle(); }}>
          <span ref={swing} className="lamp-swing">
            <svg aria-hidden viewBox="0 0 56 78" className="lamp-cord"><line ref={cord} x1="28" x2="28" y1="-260" y2="16" stroke="currentColor" strokeWidth="1.8" /></svg>
            <span ref={body} className="lamp-body"><span ref={glow} className="lamp-glow" />
              <svg aria-hidden viewBox="0 0 56 78" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path ref={glass} d="M23.4 24.5C23 29 16 31.500 16 40a12 12 0 0 0 24 0c0-8.500-7-11-7.400-15.500z" fill="var(--lit)" fillOpacity="0" /><path d="M23.200 15.500h9.600v9h-9.600zM23.200 20h9.600" /><path d="M24.500 40l2.300-4 2.400 4 2.300-4" strokeWidth="1.6" /></svg>
              <span className="lamp-name">{open ? "Close" : "Menu"}</span>
            </span>
          </span>
        </button>
      </header>
      <div ref={panel} id="site-menu" className="light" role="dialog" aria-modal="true" aria-label="Menu" inert={!open} style={{ visibility: "hidden" }} onPointerMove={follow} onPointerDown={follow}>
        <div aria-hidden className="light-dark" /><div aria-hidden className="light-beam"><div className="light-tilt"><div className="light-cone" /></div></div>
        <nav aria-label="Main" className="light-words"><div aria-hidden className="light-beam"><div ref={pool} className="light-at"><div className="light-pool" /></div></div>
          <ul>{MENU.map((m, i) => <li key={m.href}><Link href={m.href} ref={(n) => { words.current[i] = n; }} aria-current={i === current ? "page" : undefined} data-on={i === lit} className="light-word" onFocus={() => setHover(i)} onClick={(e) => choose(e, i)}><span>{m.label}</span></Link></li>)}</ul>
        </nav>
        <div ref={figure} aria-hidden className="light-guide">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small ready-made picture shown until the 3D character is there, and on devices without 3D */}
          {used && real !== id && <img src={`/characters/point/${id}.webp`} alt="" />}
          {used && env?.gl && <Guard><LightGuide key={id} id={id} angle={angle} word={lit} still={env.still} low={env.low} run={open} onReady={() => setReal(id)} /></Guard>}
        </div>
        <div className="light-foot"><button type="button" onClick={() => { setOpenAt(null); chooseAgain(); }}>Change character</button><a href={SITE.phoneHref}>{SITE.phone}</a></div>
      </div>
      <div ref={burst} aria-hidden className="light-burst" />
    </>
  );
}
