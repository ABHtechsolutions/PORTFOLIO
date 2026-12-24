"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useOnScreen } from "@/components/characters/Figure";
import { STEPS } from "@/data/steps";
import { jumpTo } from "@/lib/scroll";
import { after, REST, stateAt, TURNS } from "./pile";
import { Sheet } from "./Sheet";

const MOVES = "(prefers-reduced-motion: no-preference) and (min-height: 520px)", WIDE = "(min-width: 900px)";
/** One sheet: how far it lies on the pile, in the row and forward (0 to 1), and how far a finger has pulled it sideways. */
type Lay = { put: number; row: number; near: number; pull: number };

/**
 * Third section of the home page: the same restaurant page on four sheets, laid on top of each other while the page scrolls, then side by side.
 * Without script, with reduced motion or on a very low screen it is the finished row, still.
 */
export function Steps({ pictures }: { pictures: (string | null)[] }) {
  const box = useRef<HTMLElement>(null), pick = useRef<(n: number, keys?: boolean) => void>(() => {}), { on } = useOnScreen(box, "0px");
  const [live, setLive] = useState(false), [told, setTold] = useState(0), [row, setRow] = useState(false), [front, setFront] = useState<number | null>(null);
  useEffect(() => { const m = matchMedia(MOVES), f = () => setLive(m.matches), id = requestAnimationFrame(f); m.addEventListener("change", f); return () => { cancelAnimationFrame(id); m.removeEventListener("change", f); }; }, []);
  useEffect(() => { if (!on) return; const el = document.documentElement; el.dataset.steps = ""; return () => { delete el.dataset.steps; }; }, [on]); // the walking guide leaves this section alone

  useEffect(() => {
    const el = box.current; if (!live || !el) return; gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);
    const all = <T extends Element>(q: string) => [...el.querySelectorAll<T>(q)], sheets = all<HTMLElement>(".sheet"), slots = all<HTMLElement>(".sheet-slot"), marks = all<SVGPathElement>("[data-mark]"), stage = el.querySelector<HTMLElement>(".steps-stage")!, wide = matchMedia(WIDE);
    const lay: Lay[] = STEPS.map(() => ({ put: 0, row: 0, near: 0, pull: 0 })); let size = { w: 1, h: 1, x: 0, y: 0, W: 1, H: 1 }, to: { x: number; y: number; k: number }[] = [], state = 0, order = [0, 1, 2, 3], chosen: number | null = null, asked = false, busy = false;
    gsap.set(marks, { drawSVG: "0%" });

    // ---------- everything that moves is written here, once per frame, as one transform per sheet ----------
    const paint = () => { asked = false; lay.forEach((l, i) => {
      const r = REST[i], n = sheets[i], away = 1 - l.put, phone = !wide.matches, pile = { x: r.x * size.w + away * (size.W - size.x + size.w * 0.12), y: r.y * size.w + away * size.h * 0.1, a: r.a + away * 7 }, slot = to[i], k = phone ? 0 : l.row;
      const x = pile.x + (slot.x - pile.x) * k + l.pull, y = pile.y + (slot.y - pile.y) * k - l.near * size.h * 0.03 * slot.k, s = (1 + (slot.k - 1) * k) * (1 + 0.1 * l.near), a = (pile.a * (1 - k) + r.a * 0.5 * k) * (1 - l.near) + (l.pull / size.w) * 6;
      n.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${a.toFixed(3)}deg) scale(${s.toFixed(4)})`; n.style.visibility = l.put > 0.001 ? "visible" : "hidden";
    }); }, ask = () => { if (!asked) { asked = true; requestAnimationFrame(paint); } };
    const stack = () => sheets.forEach((n, i) => { n.style.zIndex = String(1 + order.indexOf(i) + (wide.matches && chosen === i ? 10 : 0)); });
    const measure = () => {
      const n = sheets[0], s = stage.getBoundingClientRect(); size = { w: n.offsetWidth, h: n.offsetHeight, x: n.offsetLeft, y: n.offsetTop, W: stage.clientWidth, H: stage.clientHeight };
      to = slots.map((slot) => { const b = slot.getBoundingClientRect(); return { x: b.left - s.left + b.width / 2 - (size.x + size.w / 2), y: b.top - s.top + b.height / 2 - (size.y + size.h / 2), k: Math.min(b.width / size.w, b.height / size.h) || 1 }; }); stack(); ask();
    };

    // ---------- one simple move ----------
    let held: { x: number; t: number; id: number } | null = null;
    const move = (l: Lay, v: Partial<Lay>, duration = 0.7, delay = 0, ease = "power3.out", then?: () => void) => { gsap.killTweensOf(l, Object.keys(v).join(",")); gsap.to(l, { ...v, duration, delay, ease, onUpdate: ask, onComplete: then }); }; // the latest order counts, also over one that still waits
    const draw = (i: number, yes: boolean, delay = 0) => gsap.to(marks[i], { drawSVG: yes ? "100%" : "0%", duration: yes ? 0.45 : 0.15, delay, ease: yes ? "power1.inOut" : "none", overwrite: true });
    let telling: gsap.core.Tween | null = null; const tell = (n: number, delay: number) => { telling?.kill(); telling = gsap.delayedCall(delay, () => setTold(n)); };
    const bring = (n: number | null) => { if (chosen === n) return; if (wide.matches) { if (chosen !== null) move(lay[chosen], { near: 0 }, 0.35); if (n !== null) move(lay[n], { near: 1 }, 0.35); } chosen = n; setFront(n); stack(); };
    const go = (next: number) => {
      if (next === state) return; const was = state, up = next > was; state = next; let late = 0;
      for (let i = 0; i < 4; i++) { const n = up ? i : 3 - i, lies = n < next; if (lies === n < was) continue; move(lay[n], { put: lies ? 1 : 0 }, 0.7, late, lies ? "power3.out" : "power2.inOut"); draw(n, lies, lies ? late + 0.6 : 0); late += 0.13; }
      if ((next === 5) !== (was === 5)) { if (next !== 5) { busy = false; held = null; bring(null); order = [0, 1, 2, 3]; stack(); lay.forEach((l) => move(l, { pull: 0 }, 0.3)); } lay.forEach((l, i) => move(l, { row: next === 5 ? 1 : 0 }, 0.7, late + i * 0.03)); }
      setRow(next === 5); const top = Math.min(4, next); if (next === 5 && !wide.matches) { chosen = 3; setFront(3); }
      if (next === 5) tell(wide.matches ? 0 : 4, 0); else tell(top, up ? Math.max(0, late - 0.13) + 0.6 : 0.1);
    };
    const track = ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onUpdate: () => look(), onRefresh: () => { measure(); look(); } });
    function look() { const top = el!.getBoundingClientRect().top, vh = innerHeight; go(stateAt(-top / vh, top < vh * 0.42)); }

    // ---------- the last picture: a sheet comes forward; on a phone the pile is swiped ----------
    const turn = (way: 1 | -1, n = after(chosen ?? 3, way)) => {
      const old = chosen ?? 3; if (busy || n === old || state !== 5) return; busy = true; order = [...order.filter((i) => i !== n && i !== old), n, old]; stack(); setFront(n); setTold(n + 1); chosen = n;
      move(lay[old], { pull: -way * size.w * 1.06 }, 0.32, 0, "power2.out", () => { order = [old, ...order.filter((i) => i !== old)]; stack(); move(lay[old], { pull: 0 }, 0.38, 0, "power2.inOut", () => { busy = false; }); });
    };
    pick.current = (n, keys) => { if (keys && state !== 5) { jumpTo(scrollY + el.getBoundingClientRect().top + (TURNS[3] + 0.3) * innerHeight); return; } if (state !== 5) return; if (wide.matches) bring(keys ? n : chosen === n ? null : n); else if (n !== chosen) turn(1, n); };
    let touched = false;
    const over = (e: PointerEvent) => { if (e.pointerType === "mouse" && wide.matches && state === 5) bring(sheets.indexOf(e.currentTarget as HTMLElement)); }, out = (e: PointerEvent) => { if (e.pointerType === "mouse" && wide.matches) bring(null); };
    const down = (e: PointerEvent) => { touched = e.pointerType !== "mouse"; if (wide.matches || state !== 5 || busy) return; held = { x: e.clientX, t: e.timeStamp, id: e.pointerId }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
    const drag = (e: PointerEvent) => { if (held?.id !== e.pointerId || chosen === null) return; const l = lay[chosen], dx = e.clientX - held.x; gsap.killTweensOf(l, "pull"); l.pull = dx; const n = after(chosen, dx < 0 ? 1 : -1); if (order[2] !== n) { order = [...order.filter((i) => i !== n && i !== chosen), n, chosen]; stack(); } ask(); };
    const drop = (e: PointerEvent) => { if (held?.id !== e.pointerId || chosen === null) return; const dx = e.clientX - held.x, fast = Math.abs(dx) / Math.max(1, e.timeStamp - held.t) > 0.45 && Math.abs(dx) > 24; held = null; if (e.type === "pointerup" && (fast || Math.abs(dx) > size.w * 0.24)) turn(dx < 0 ? 1 : -1); else move(lay[chosen], { pull: 0 }, 0.35); };
    const tap = (e: MouseEvent) => { if (wide.matches && touched) pick.current(sheets.indexOf(e.currentTarget as HTMLElement)); };
    const on = [["pointerenter", over], ["pointerleave", out], ["pointerdown", down], ["pointermove", drag], ["pointerup", drop], ["pointercancel", drop], ["click", tap]] as [string, EventListener][]; for (const n of sheets) for (const [k, f] of on) n.addEventListener(k, f);
    const change = () => { bring(null); if (state === 5) { chosen = wide.matches ? null : 3; order = [0, 1, 2, 3]; setFront(chosen); setTold(wide.matches ? 0 : 4); } measure(); }; wide.addEventListener("change", change);
    const watch = new ResizeObserver(measure); watch.observe(stage); measure(); look();
    return () => {
      watch.disconnect(); wide.removeEventListener("change", change); track.kill(); telling?.kill(); gsap.killTweensOf(lay); gsap.killTweensOf(marks); gsap.set(marks, { clearProps: "all" }); pick.current = () => {};
      for (const n of sheets) { n.removeAttribute("style"); for (const [k, f] of on) n.removeEventListener(k, f); } setTold(0); setRow(false); setFront(null);
    };
  }, [live]);

  return (
    <section ref={box} id="steps" data-guide="idea" data-live={live ? "" : undefined} data-row={row} aria-labelledby="steps-title" className="steps">
      <div className="steps-stage">
        <div className="steps-head">
          <h2 id="steps-title">How an idea becomes a website.</h2>
          <div aria-hidden className="steps-now">{STEPS.map((s, i) => <div key={s.id} data-on={told === i + 1}><b>{s.title}</b><span>{s.line}</span></div>)}</div>
        </div>
        <ol className="sheets">
          {STEPS.map((s, i) => (
            <li key={s.id}>
              <div className="sheet"><Sheet n={i} picture={pictures[i]} /></div><div className="sheet-slot" />
              <div className="sheet-cap"><h3>{live ? <button type="button" aria-pressed={front === i} onClick={() => pick.current(i)} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) pick.current(i, true); }}>{s.title}</button> : s.title}</h3><p>{s.line}</p></div>
            </li>
          ))}
        </ol>
        <p className="steps-kind">Concept design</p>
      </div>
    </section>
  );
}
