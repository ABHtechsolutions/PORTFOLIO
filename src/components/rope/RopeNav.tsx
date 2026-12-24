"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { getAudience } from "@/data/audiences";
import { MENU, SITE } from "@/data/site";
import { accentText, luminanceOf } from "@/lib/accent";
import { useAudience, useGateOpen } from "@/lib/audience";
import { apart, behind, inkOn } from "@/lib/ink";
import { holdPage, justJumped } from "@/lib/scroll";
import { chooseAgain } from "@/lib/stage";
import { COUNT, FRAMES } from "./frames";
import { Reel } from "./Reel";
import { Walker } from "./walker";

const here = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/for/") : path === href || path.startsWith(href + "/"));
const never = () => () => {}, calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, TALK = MENU.length, SMALL = "(max-width: 759px)";
/** The visitor's colour for a word, as strong as it can be and still easy to read on this background; otherwise the colour of the other words. */
function hot(id: string, back: number) { const a = getAudience(id)?.accent; if (!a) return ""; const of = back > 0.5 ? [a, accentText(a)] : [a, getComputedStyle(document.documentElement).getPropertyValue("--lit").trim()]; return of.find((c) => /^#/.test(c) && apart(luminanceOf(c), back) >= 4.5) ?? ""; }

/** "The tightrope": one line between the logo and the chat button, six words below it, and the chosen character walking on it. */
export function RopeNav() {
  const path = usePathname(), who = useAudience(), id = who?.id ?? "other", gate = useGateOpen(), known = useSyncExternalStore(never, () => true, () => false), current = MENU.findIndex((m) => here(path, m.href));
  const [hover, setHover] = useState(-1), [ask, setAsk] = useState<number | null>(null), [openAt, setOpenAt] = useState<string | null>(null), open = openAt === path && !gate; // a new page always starts with the menu closed
  const head = useRef<HTMLElement>(null), logo = useRef<HTMLAnchorElement>(null), talk = useRef<HTMLAnchorElement>(null), burger = useRef<HTMLButtonElement>(null), svg = useRef<SVGSVGElement>(null), done = useRef<SVGPathElement>(null), rest = useRef<SVGPathElement>(null), man = useRef<HTMLDivElement>(null), reel = useRef<HTMLImageElement>(null), hit = useRef<HTMLButtonElement>(null), change = useRef<HTMLButtonElement>(null), drop = useRef<HTMLDivElement>(null), dropMan = useRef<HTMLDivElement>(null), dropReel = useRef<HTMLImageElement>(null), words = useRef<(HTMLAnchorElement | null)[]>([]), big = useRef<(HTMLAnchorElement | null)[]>([]), walker = useRef<Walker | null>(null), away = useRef(false), spot = useRef(-1);
  const lit = hover >= 0 && hover < TALK ? hover : current;

  // ---------- where the line is tied, and where the character has to be ----------
  const stand = useCallback(() => {
    const w = walker.current, l = logo.current, n = head.current; if (!w || !l || !n) return; const small = matchMedia(SMALL).matches, wide = n.clientWidth, x0 = l.offsetLeft + l.offsetWidth + 10, end = (small ? burger : talk).current ?? l, x1 = end.offsetLeft - (small ? 4 : 10), y = l.offsetTop + l.offsetHeight / 2;
    n.style.setProperty("--x0", `${x0}px`); n.style.setProperty("--x1", `${x1}px`); w.measure({ x0, x1, y, wide, size: 48, top: 42 });
    const i = spot.current, a = i >= 0 && i < TALK ? words.current[i] : null, slot = (x1 - x0) / MENU.length; w.go(small ? (x0 + x1) / 2 : i === TALK ? x1 - 20 : a ? x0 + slot * (i + 0.5) : x0 + 30, i === TALK && !small);
  }, []);
  useLayoutEffect(() => {
    const w = new Walker({ head: head.current!, man: man.current!, reel, done: done.current!, rest: rest.current! }, calm()); walker.current = w; stand(); const f = new ResizeObserver(stand); f.observe(head.current!); f.observe(logo.current!); f.observe(talk.current!); void document.fonts.ready.then(stand);
    return () => { f.disconnect(); w.end(); walker.current = null; };
  }, [stand]);
  useEffect(() => { spot.current = hover >= 0 ? hover : current; stand(); }, [hover, current, stand]);
  const have = useCallback((yes: boolean) => { walker.current?.weigh(yes); if (hit.current) hit.current.hidden = !yes; }, []);

  // ---------- reading on: the words go up and the line becomes a reading line; as soon as the page moves up they are back ----------
  const show = useCallback((up: boolean) => { if (away.current === up) return; away.current = up; const n = head.current; if (n) n.dataset.away = String(up); if (up) setAsk(null); walker.current?.hide(up); }, []);
  useEffect(() => {
    let last = scrollY, sum = 0, due = 0, late = 0, tall = 1; const el = head.current!, root = document.documentElement, skip = (e: Element) => el.contains(e) || !!e.closest("[data-guide-root],.drop");
    const ink = () => {
      due = 0; if (document.hidden || root.dataset.gate || root.dataset.menu !== undefined) return; const seen = (n: HTMLElement | SVGElement | null) => { const r = n?.getBoundingClientRect(); return r && r.width && r.bottom > 4 ? r : null; }, set = (n: HTMLElement | SVGElement, k: string, v: string) => { if (n.dataset[k] !== v) n.dataset[k] = v; };
      for (const n of [logo.current, burger.current]) { const r = seen(n); if (n && r) set(n, "ink", inkOn(behind(r, skip))); }
      const s = svg.current!, y = away.current ? 42 : logo.current!.offsetTop + 22, line = inkOn(behind(new DOMRect(0, y - 1, innerWidth, 2), skip)); set(s, "ink", line); if (change.current) set(change.current, "ink", line);
      for (const n of words.current) { const r = seen(n); if (!n || !r) continue; const b = behind(r, skip); set(n, "ink", inkOn(b)); const c = hot(root.dataset.audience ?? "other", b); if (n.style.getPropertyValue("--hot") !== c) n.style.setProperty("--hot", c); }
      const t = talk.current, r = seen(t); if (t && r) { const b = behind(r, skip), a = getAudience(root.dataset.audience ?? "")?.accent ?? "#2F55E8"; set(t, "ink", inkOn(b)); set(t, "same", apart(luminanceOf(a), b) < 1.7 ? inkOn(b) : ""); }
    }, soon = () => { if (!due) due = window.setTimeout(ink, 70); clearTimeout(late); late = window.setTimeout(ink, 650); }; // and once more when everything has settled
    const size = () => { tall = Math.max(1, root.scrollHeight - innerHeight); }, grown = new ResizeObserver(() => { size(); f(); });
    function f() { soon(); const y = scrollY, d = y - last; last = y; if (root.dataset.menu !== undefined) return; walker.current?.progress(Math.min(1, Math.max(0, y / tall))); if (y < 60) { show(false); sum = 0; return; } if (justJumped()) return; sum = Math.sign(d) === Math.sign(sum) ? sum + d : d; if (sum > 14) show(true); else if (sum < -6) show(false); }
    const focus = () => show(false); size(); f(); grown.observe(document.body); const seen = new MutationObserver(soon); seen.observe(root, { attributes: true }); addEventListener("scroll", f, { passive: true }); el.addEventListener("focusin", focus);
    return () => { clearTimeout(due); clearTimeout(late); grown.disconnect(); seen.disconnect(); removeEventListener("scroll", f); el.removeEventListener("focusin", focus); };
  }, [path, show, gate]);

  // ---------- the character is asked: "Change character" ----------
  useEffect(() => {
    if (ask === null) return; change.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setAsk(null); hit.current?.focus({ preventScroll: true }); } }, out = (e: PointerEvent) => { if (!(e.target as Element).closest(".rope-change,.rope-hit")) setAsk(null); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", out); return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", out); };
  }, [ask]);
  const question = () => { if (ask !== null) { setAsk(null); return; } const x = walker.current?.at ?? 0; walker.current?.wake(); setAsk(Math.max(88, Math.min(innerWidth - 88, x))); };

  // ---------- phones: the line hangs down and the character slides to the page you are on ----------
  useEffect(() => {
    if (!open) return; const el = document.documentElement, gap = innerWidth - el.clientWidth; el.style.overflow = "hidden"; if (gap) document.body.style.paddingRight = `${gap}px`; el.dataset.menu = ""; holdPage(true);
    const out = [document.getElementById("main"), document.querySelector<HTMLElement>("[data-site] > footer"), document.querySelector<HTMLElement>("[data-guide-root]"), logo.current].filter((n) => !!n); out.forEach((n) => { n.inert = true; });
    const line = drop.current!.querySelector(".drop-line"), m = dropMan.current!, r = dropReel.current, a = big.current[Math.max(0, current)]!, y = a.getBoundingClientRect().top - drop.current!.getBoundingClientRect().top + a.offsetHeight / 2 + 40, pose = (n: number) => { if (r) r.style.transform = `translate3d(${(-100 * n) / COUNT}%,0,0)`; }; pose(FRAMES.climb[0]);
    const t = gsap.timeline(); if (calm()) t.set(line, { scaleY: 1 }).set(m, { y }); else { const p = { k: 0 }; t.fromTo(line, { scaleY: 0 }, { scaleY: 1, duration: 0.42, ease: "power3.out" }, 0).fromTo(m, { y: -60 }, { y, duration: 0.75, ease: "power2.out" }, 0.1).to(p, { k: 5.99, duration: 0.7, ease: "power1.out", onUpdate: () => pose(FRAMES.climb[Math.floor(p.k) % 2]) }, 0.1); }
    const wide = matchMedia(SMALL), shut = () => { if (!wide.matches) setOpenAt(null); }; wide.addEventListener("change", shut);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setOpenAt(null); burger.current?.focus(); return; }
      if (e.key !== "Tab") return; const all = [burger.current!, ...drop.current!.querySelectorAll<HTMLElement>("a,button")], at = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    };
    document.addEventListener("keydown", key);
    return () => { t.kill(); wide.removeEventListener("change", shut); document.removeEventListener("keydown", key); delete el.dataset.menu; el.style.overflow = ""; document.body.style.paddingRight = ""; if (!el.dataset.gate) holdPage(false); out.forEach((n) => { n.inert = false; }); };
  }, [open, current]);
  const again = () => { setAsk(null); setOpenAt(null); chooseAgain(); };

  return (
    <>
      <header ref={head} className="rope" data-away="false" data-open={open}>
        <svg ref={svg} aria-hidden className="rope-line rope-ink"><path ref={rest} /><path ref={done} /></svg>
        <Link ref={logo} href="/" aria-label="ABH Tech Solutions, home" className="rope-logo rope-ink"><b>ABH</b> <span>Tech Solutions</span></Link>
        <nav aria-label="Main" onPointerLeave={() => setHover(-1)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHover(-1); }}>
          <ul className="rope-words">{MENU.map((m, i) => <li key={m.href}><Link href={m.href} ref={(n) => { words.current[i] = n; }} aria-current={i === current ? "page" : undefined} data-on={i === lit} className="rope-ink" onPointerEnter={(e) => { if (e.pointerType !== "touch") setHover(i); }} onFocus={() => setHover(i)} onClick={() => walker.current?.pick()}><span>{m.label}</span><b aria-hidden>{m.label}</b></Link></li>)}</ul>
          <a ref={talk} href={SITE.chatHref} target="_blank" rel="noopener noreferrer" aria-label="Talk to ABH on WhatsApp (opens in a new tab)" className="rope-talk" onPointerEnter={(e) => { if (e.pointerType !== "touch") setHover(TALK); }} onFocus={() => setHover(TALK)}>Talk to ABH</a>
        </nav>
        <div ref={man} className="rope-man">{known && <Reel ref={reel} id={id} size={48} onHave={have} />}<button ref={hit} type="button" className="rope-hit" aria-label={`${who?.label ?? "Your character"}: change character`} aria-expanded={ask !== null} onClick={question} /></div>
        {ask !== null && <button ref={change} type="button" className="rope-change" style={{ transform: `translate3d(calc(${ask.toFixed(0)}px - 50%),0,0)` }} onClick={again}>Change character</button>}
        <button ref={burger} type="button" className="rope-menu rope-ink" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpenAt(open ? null : path)}>{open ? "Close" : "Menu"}</button>
      </header>
      <div ref={drop} id="site-menu" className="drop" role="dialog" aria-modal="true" aria-label="Menu" data-open={open} inert={!open}>
        <div className="drop-in">
          <span aria-hidden className="drop-line" /><div ref={dropMan} aria-hidden className="drop-man">{open && <div style={{ position: "absolute", left: -13 }}><Reel ref={dropReel} id={id} size={92} /></div>}</div>
          <nav aria-label="Main" className="drop-words">{MENU.map((m, i) => <Link key={m.href} href={m.href} ref={(n) => { big.current[i] = n; }} aria-current={i === current ? "page" : undefined} onClick={() => { if (path === m.href) setOpenAt(null); }}>{m.label}</Link>)}</nav>
          <div className="drop-foot"><a href={SITE.chatHref} target="_blank" rel="noopener noreferrer" className="drop-talk">Talk to ABH</a><button type="button" onClick={again}>Change character</button><a href={SITE.phoneHref}>{SITE.phone}</a></div>
        </div>
      </div>
    </>
  );
}
