"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { STAGES } from "@/data/process";
import { useAudience } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import { jumpTo } from "@/lib/scroll";
import { EACH, HAND_PICTURE, HAND_SIZE, LAND, landedAt, placeOf, stageAt, SAYS, STICKERS, timeOf, travel, UP } from "./plan";
import { letLoose, type Loose } from "./loose";
import { peel, StickerBack, StickerFace } from "./StickerFace";

/** The strip under the pinned part, --rest in globals.css. */
const REST = 64;

/** "Seven steps in one hand": every step is a sticker that lands on an open hand. Without motion it is the finished hand beside a plain list. */
export function HandSteps({ photos = null }: { /** Seven photos, one gesture for every step. */ photos?: string[] | null }) {
  const env = useGfx(), live = !!env && !env.still, who = useAudience(), root = useRef<HTMLElement>(null), api = useRef<{ look: (i: number) => void; clap: () => void; go: (i: number) => void } | null>(null), [five, setFive] = useState(false), loose = useRef<Loose | null>(null), settled = useRef<(i: number) => boolean>(() => true), [away, setAway] = useState(0);
  const picture = HAND_PICTURE ?? `/hand/${who?.id ?? "other"}.webp`;

  useEffect(() => {
    const el = root.current; if (!el || !live) return; gsap.registerPlugin(ScrollTrigger); const q = gsap.utils.selector(el), rig = q(".hand-rig")[0], stage = q(".hand-stage")[0] as HTMLElement, steps = q(".hand-step"), stickers = q(".st") as HTMLElement[], fly = q(".st-fly") as HTMLElement[], faces = q(".st .st-svg[data-peel]") as unknown as SVGSVGElement[];
    const lines = steps.map((s) => [...s.querySelectorAll("[data-line]")]), folds = stickers.map(() => ({ k: 0 })), draw = (i: number) => () => { if (loose.current) loose.current.fold(i, folds[i].k); else peel(faces[i], folds[i].k); }; let landed = 0, looking = -1, shown = -1, want = -1;

    // ---------- the text: the old line goes up, the new one comes in ----------
    lines.forEach((l) => gsap.set(l, { yPercent: 115 }));
    // the hand has something to say about every step, and shows its gesture for it
    const tip = q(".hand-tip")[0] as HTMLElement, shots = q(".hand-shot") as HTMLElement[], say = (n: number) => { gsap.killTweensOf(tip); shots.forEach((s, i) => { s.dataset.on = String(i === Math.max(0, n)); }); if (n < 0) { gsap.to(tip, { scale: 0, duration: 0.15 }); return; } gsap.timeline().to(tip, { scale: 0, duration: 0.12, ease: "power2.in" }).call(() => { tip.textContent = SAYS[n]; }).to(tip, { scale: 1, duration: 0.34, ease: "back.out(2)" }, 0.2); };
    const text = () => { const next = looking >= 0 ? looking : landed - 1; if (next === shown) return; const way = next > shown ? 1 : -1; if (shown >= 0) gsap.to(lines[shown], { yPercent: -115 * way, duration: 0.3, ease: "power2.in", overwrite: true }); if (next >= 0) gsap.fromTo(lines[next], { yPercent: 115 * way }, { yPercent: 0, duration: 0.42, delay: 0.1, ease: "power3.out", stagger: 0.03, overwrite: true }); steps.forEach((s, i) => { if (i === next) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current"); }); shown = next; say(next); };

    // ---------- one timeline for everything; scrolling only says where on it to go ----------
    const t = gsap.timeline({ paused: true, onUpdate: () => { const n = landedAt(t.time()); if (n !== landed) { landed = n; looking = -1; stickers.forEach((s, i) => { s.dataset.on = String(i < n); }); } if (n < 7) loose.current?.hint(false); else if (t.time() >= timeOf(7) - 1e-3) loose.current?.hint(true); text(); } });
    t.fromTo(rig, { yPercent: 112 }, { yPercent: 0, duration: UP, ease: "back.out(1.25)" }, 0);
    stickers.forEach((s, i) => {
      const at = UP + i * EACH, side = i % 2 ? 1 : -1, big = i === 5 ? 1.7 : 2.6;
      t.fromTo(fly[i], { opacity: 0 }, { opacity: 1, duration: 0.1, ease: "none" }, at).fromTo(fly[i], { x: () => -stage.offsetWidth * 0.2, y: () => stage.offsetHeight * (i === 1 || i === 2 || i === 3 ? 0.3 : -0.26), scale: big, rotation: side * 26 }, { x: 0, y: 0, scale: 1, rotation: 0, duration: LAND, ease: "power2.in" }, at).fromTo(fly[i], { rotationY: -360 }, { rotationY: 0, duration: LAND * 0.86, ease: "sine.inOut", onUpdate: () => { fly[i].dataset.back = String(Math.cos((Number(gsap.getProperty(fly[i], "rotationY")) * Math.PI) / 180) < 0); } }, at)
        .fromTo(folds[i], { k: 0.62 }, { k: 0, duration: 0.3, ease: "power2.out", onUpdate: draw(i) }, at + LAND).to(fly[i], { scaleX: 1.08, scaleY: 0.92, duration: 0.07, ease: "sine.out" }, at + LAND).to(fly[i], { scaleX: 1, scaleY: 1, duration: 0.24, ease: "back.out(2.4)" }, at + LAND + 0.07)
        .to(rig, { yPercent: i === 5 ? 2.6 : 1.5, rotation: (STICKERS[i].x - 46) * 0.035, duration: 0.09, ease: "sine.out" }, at + LAND).to(rig, { yPercent: 0, rotation: 0, duration: 0.28, ease: "back.out(2.2)" }, at + LAND + 0.09);
    });
    const end = timeOf(7); t.to(rig, { rotation: -7, duration: 0.24, ease: "sine.inOut" }, end).to(rig, { rotation: 6, duration: 0.3, ease: "sine.inOut" }).to(rig, { rotation: -4, duration: 0.28, ease: "sine.inOut" }).to(rig, { rotation: 0, duration: 0.3, ease: "sine.inOut" }).fromTo(q(".hand-say"), { scale: 0, rotation: -12 }, { scale: 1, rotation: -4, duration: 0.42, ease: "back.out(2)" }, end + 0.55).fromTo(q(".hand-tip-in"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.15 }, end + 0.4).to({}, { duration: 0.01 }, timeOf(8) - 0.01);
    settled.current = (i) => t.time() >= UP + i * EACH + LAND + 0.31;
    const go = (n: number) => { if (n === want) return; want = n; const to = timeOf(n);
      // going back: whatever is loose returns to the hand first
      if (to < t.time() && loose.current?.count()) { t.pause(); gsap.killTweensOf(t); loose.current.home(true, () => { const w = want; want = -2; go(w); }); return; }
      gsap.to(t, { time: to, duration: travel(t.time(), to), ease: "none", overwrite: true }); };
    let sized = -1e9; const size = () => { sized = performance.now(); }; addEventListener("resize", size);
    const sync = () => { if (loose.current?.count() && performance.now() - sized < 700) return; /* another window size moves the page a little; that is not the visitor going back */ const r = el.getBoundingClientRect(), long = r.height - REST - stage.offsetHeight; go(r.top > innerHeight * 0.62 ? -1 : r.top > 0 || long <= 0 ? 0 : stageAt(-r.top / long)); };
    const st = ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onUpdate: sync, onToggle: sync, onRefresh: sync }); t.time(0.001).time(0); faces.forEach((f) => peel(f, 0)); sync();

    // ---------- the hand in reach: it leans a little to the cursor, corners come up, and it takes a high five ----------
    const off: (() => void)[] = [], tilt = q(".hand-tilt")[0], fine = matchMedia("(pointer: fine)").matches;
    if (fine) { const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.6, ease: "power2" }), ry = gsap.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power2" }), x = gsap.quickTo(tilt, "x", { duration: 0.6, ease: "power2" }); const move = (e: PointerEvent) => { const a = (e.clientX / innerWidth) * 2 - 1, b = (e.clientY / innerHeight) * 2 - 1; ry(a * 4); rx(-b * 3); x(a * 6); }, back = () => { ry(0); rx(0); x(0); }; stage.addEventListener("pointermove", move, { passive: true }); stage.addEventListener("pointerleave", back); off.push(() => { stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerleave", back); }); }
    const look = (i: number) => { if (i >= landed) return; if (looking >= 0 && looking !== i) { const o = looking; gsap.to(folds[o], { k: 0, duration: 0.25, onUpdate: draw(o), overwrite: "auto" }); } looking = i; if (i >= 0) gsap.to(folds[i], { k: 0.62, duration: 0.3, ease: "back.out(1.8)", onUpdate: draw(i), overwrite: "auto" }); text(); };
    let clapping: gsap.core.Timeline | null = null;
    const clap = () => { if (clapping?.isActive()) return; const c = gsap.timeline(); clapping = c; c.to(q(".hand-clap"), { scale: 0.93, duration: 0.09, ease: "power2.in" }).to(q(".hand-clap"), { scale: 1, duration: 0.5, ease: "elastic.out(1.2,.45)" }).fromTo(q(".hand-lines"), { opacity: 1, scale: 0.55 }, { scale: 1.12, duration: 0.42, ease: "power3.out" }, 0.08).to(q(".hand-lines"), { opacity: 0, duration: 0.2 }, 0.32);
      q(".st-jump").forEach((s, i) => c.to(s, { y: -26 - (i % 3) * 9, rotation: i % 2 ? 9 : -9, duration: 0.18, ease: "power2.out" }, 0.09 + (i % 4) * 0.02).to(s, { y: 0, rotation: 0, duration: 0.5, ease: "bounce.out" }, 0.27 + (i % 4) * 0.02)); c.to(q(".hand-say"), { scale: 0, duration: 0.18, ease: "back.in(2)" }, 0.1); };
    const goTo = (i: number) => { const r = el.getBoundingClientRect(); jumpTo(scrollY + r.top + (r.height - REST - stage.offsetHeight) * placeOf(i + 1)); };
    api.current = { look, clap, go: (i) => { if (i >= landed) goTo(i); else look(i); } };
    return () => { api.current = null; settled.current = () => true; removeEventListener("resize", size); off.forEach((f) => f()); st.kill(); clapping?.kill(); gsap.killTweensOf([t, ...folds, ...lines.flat()]); t.revert(); gsap.set([...lines.flat(), tilt, ...q(".hand-clap,.st-jump,.hand-lines,.hand-say,.hand-tip,.hand-tip-in")], { clearProps: "all" }); faces.forEach((f) => peel(f, 0)); stickers.forEach((s) => { delete s.dataset.on; }); fly.forEach((f) => { delete f.dataset.back; }); };
  }, [live]);

  // the stickers can be pulled off, with and without the scroll animation; the code for it arrives when the section is near
  useEffect(() => {
    const el = root.current; if (!el || !env) return; let mine: Loose | null = null, gone = false;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); letLoose(el, { calm: !live, ready: (i) => settled.current(i), count: setAway }).then((l) => { if (gone) { l.kill(); return; } mine = loose.current = l; if (!live) l.hint(true); }).catch((err: unknown) => console.error("The stickers could not be made loose", err)); }, { rootMargin: "60% 0px" }); io.observe(el);
    return () => { gone = true; io.disconnect(); loose.current = null; mine?.kill(); };
  }, [env, live]);

  const highFive = (e: React.MouseEvent) => { api.current?.clap(); setFive(true); if (!e.detail) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(".hand-start")?.focus()); }; // from the keyboard: on to the new button
  return (
    <section ref={root} id="process" data-live={live ? "" : undefined} data-guide-off className="hand" aria-labelledby="hand-title">
      <div className="hand-stage">
        <div className="hand-text">
          <h2 id="hand-title">Seven steps, no surprises.</h2>
          <ol>{STAGES.map((s, i) => (
            <li key={s.n} className="hand-step"><p className="hand-no"><span data-line>{i + 1} / 7</span></p><h3><span data-line>{s.title}</span></h3><p className="hand-short"><span data-line>{s.short}</span></p></li>
          ))}</ol>
          <div className="hand-more"><Link href="/process" className="hand-link">See what happens in each step</Link><Link href="/contact" className="hand-start" data-on={five} tabIndex={five ? undefined : -1} aria-hidden={five ? undefined : true}>Start step one</Link></div>
        </div>
        <div className="hand-side"><div className="hand-tilt"><div className="hand-rig"><div className="hand-clap">
          {/* eslint-disable @next/next/no-img-element -- ready-made pictures whose places are measured in percent */}
          {photos ? photos.map((f, i) => <img key={f} src={f} alt="" className="hand-shot" data-on={i === 0} loading="lazy" decoding="async" draggable={false} />) : <img src={picture} alt="" width={HAND_SIZE.w} height={HAND_PICTURE ? HAND_SIZE.h : 1470} loading="lazy" decoding="async" draggable={false} />}
          {/* eslint-enable @next/next/no-img-element */}
          <button type="button" className="hand-palm" aria-label="High five" onClick={highFive} />
          {STICKERS.map((s, i) => (
            <button key={s.word} type="button" className="st" style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, aspectRatio: `${s.box[0]} / ${s.box[1]}`, rotate: `${s.tilt}deg` }} aria-label={`Step ${i + 1}, ${s.word}: ${STAGES[i].short}`}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") api.current?.look(i); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") api.current?.look(-1); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) api.current?.go(i); }} onBlur={() => api.current?.look(-1)} onClick={(e) => { if (!e.detail && loose.current && settled.current(i)) { loose.current.toggle(i); return; } api.current?.go(i); if (i === 5) highFive(e); }}>
              <span className="st-jump"><span className="st-fly"><StickerFace s={s} /><StickerBack s={s} /></span></span>
            </button>
          ))}
          <svg aria-hidden viewBox="-100 -100 200 200" className="hand-lines">{Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.13; return <line key={i} x1={+(Math.cos(a) * 72).toFixed(2)} y1={+(Math.sin(a) * 72).toFixed(2)} x2={+(Math.cos(a) * 94).toFixed(2)} y2={+(Math.sin(a) * 94).toFixed(2)} />; })}</svg>
          <span aria-hidden className="hand-tip-in"><span className="hand-tip" /></span><span aria-hidden className="hand-say">High five?</span><span aria-hidden className="hand-hey-in"><span className="hand-hey">Hey! I need those.</span></span><span aria-hidden className="hand-peel">Peel me</span>
        </div></div></div></div>
        <div aria-hidden className="hand-loose">{STICKERS.map((s, i) => (
          <span key={s.word} className="lo" onPointerEnter={(e) => { if (e.pointerType === "mouse") api.current?.look(i); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") api.current?.look(-1); }} onClick={() => api.current?.look(i)}>
            <span className="lo-in"><svg viewBox={`0 0 ${s.box[0]} ${s.box[1]}`} className="st-svg lo-shade"><path d={s.path} fill="#111111" stroke="#111111" strokeWidth="19" strokeLinejoin="round" /></svg><StickerFace s={s} /></span>
          </span>
        ))}</div>
        <button type="button" className="hand-back" data-on={away > 0} tabIndex={away ? undefined : -1} aria-hidden={away ? undefined : true} onClick={(e) => { loose.current?.home(false); if (!e.detail) root.current?.querySelector<HTMLElement>(".hand-link")?.focus(); }}>Put them back</button>
      </div>
    </section>
  );
}
