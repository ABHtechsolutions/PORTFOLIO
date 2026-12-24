"use client";
/* eslint-disable react-hooks/immutability -- the shot is a mutable value animated by GSAP and read by the render loop on purpose */
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Guard } from "@/components/characters/Figure";
import { AUDIENCES } from "@/data/audiences";
import { chooseAudience, setGate } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import { prepare } from "@/components/people/sculptor";
import { arriveQuickly, heroFine, landing, linkStage, useStage } from "@/lib/stage";
import { PeopleList } from "./PeopleList";
import { ASK } from "@/data/chat";
import { COS, fieldOf, FOUR, GAP, lineUp, PITCH, Roam, SIN, TALL } from "./roam";
import type { Live, Shot } from "./StageCanvas";
import { partsOf, Story } from "./story";

const code = () => import("./StageCanvas"); const StageCanvas = dynamic(code, { ssr: false }); void code().catch(() => {}); // the 3D code is asked for at once
const SEEN = "abh-story-seen";
type Props = { sheet: RefObject<HTMLDivElement | null>; told: boolean; onTold: () => void; onStep: (v: number) => void; onFail: () => void; onSkip: (f: (() => void) | null) => void; /** Everything has been handed over: this screen may be taken out of memory. */ onGone: () => void };
type Phase = "story" | "people" | "going" | "gone";

/** The question of whoever has stepped forward, and the lines of two conversations. Stage writes the words and moves them. */
function Bubbles({ says, kept, onYes }: { says: RefObject<(HTMLDivElement | null)[]>; kept: (v: boolean) => void; onYes: () => void }) {
  return (
    <>
      <div ref={(n) => { says.current[0] = n; }} data-on="false" className="stage-bubble stage-ask" onPointerEnter={() => kept(true)} onPointerLeave={() => kept(false)}><p /><span>{ASK}</span><button type="button" onFocus={() => kept(true)} onBlur={() => kept(false)} onClick={onYes}>Yes, that&apos;s me</button></div>
      {[1, 2].map((k) => <div key={k} ref={(n) => { says.current[k] = n; }} data-on="false" aria-hidden className="stage-bubble"><p /></div>)}
    </>
  );
}
/** The people on their plain ground, and the jump of the chosen one into the hero. */
export function Stage({ sheet, told, onTold, onStep, onFail, onSkip, onGone }: Props) {
  const env = useGfx()!, tier = env.tier, router = useRouter(), path = usePathname(), { guest } = useStage(), ground = useCallback(() => fieldOf(innerWidth, innerHeight), []);
  const [sim] = useState(() => new Roam(ground())), [shot] = useState<Shot>(() => ({ u: 100, e: PITCH, x: 0, z: 0, sx: 0, sy: 0, rest: 1 }));
  const [phase, setPhase] = useState<Phase>("story"), [awake, setAwake] = useState(told), [run, setRun] = useState(true), [list, setList] = useState(false);
  const canvas = useRef<HTMLDivElement>(null), ui = useRef<HTMLDivElement>(null), flood = useRef<HTMLDivElement>(null), all = useRef<HTMLButtonElement>(null), title = useRef<HTMLHeadingElement>(null), spots = useRef<(HTMLButtonElement | null)[]>([]);
  const live = useRef<Live | null>(null), story = useRef<Story | null>(null), tl = useRef<gsap.core.Animation | null>(null), state = useRef<Phase>("story"), loaded = useRef(0), wish = useRef(-1), words = useRef<HTMLDivElement>(null), glow = useRef<HTMLDivElement>(null), sentence = useRef<HTMLParagraphElement>(null), says = useRef<(HTMLDivElement | null)[]>([]), yes = useRef(-1), shown = useRef(-2), later = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const go = useCallback((p: Phase) => { state.current = p; setPhase(p); }, []);
  /** Where the camera stands for the line-up of the story, and for life on the ground. */
  const aim = useCallback((kind: "line" | "life"): Partial<Shot> => { const w = innerWidth, h = innerHeight, z = sim.f.home; if (kind === "line") { const l = lineUp(w, h); return { u: l.u, sx: w / 2, sy: l.feet, x: 0, z, e: PITCH }; } return { u: sim.f.u, sx: w / 2, sy: h / 2 + z * SIN * sim.f.u, x: 0, z, e: PITCH }; }, [sim]);

  // ---------- the story ----------
  const alive = useCallback(() => {
    const again = document.documentElement.dataset.again !== undefined; try { localStorage.setItem(SEEN, "1"); } catch { /* private mode: the full story plays again */ }
    setAwake(true); go("people"); const s = story.current, quick = again; const t = gsap.timeline({ onComplete: onTold }); tl.current = t;
    t.to(canvas.current, { opacity: 1, duration: 0.2, ease: "sine.inOut" }, 0); if (s) t.add(s.settle(true), 0.1); const walk = 0.2; // the drawing turns into people, and in the same moment everybody else lands around them
    t.call(() => sim.gather(), [], walk).to(shot, { ...aim("life"), duration: quick ? 0.9 : 1.1, ease: "sine.inOut" }, walk).fromTo([ui.current, words.current], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: "sine.inOut" }, walk + 0.15);
    t.call(() => title.current?.focus({ preventScroll: true }), [], walk + 0.4);
  }, [aim, go, onTold, shot, sim]);
  const start = useRef(alive); useEffect(() => { start.current = alive; });
  const drawn = useCallback(() => { if (state.current === "story") start.current(); }, []);
  useLayoutEffect(() => {
    sim.f = ground(); if (told) { Object.assign(shot, aim("life")); return; } // opened later with "Change character": no story
    sim.line(FOUR, GAP); Object.assign(shot, aim("line")); const box = sheet.current; if (!box) return; const s = new Story(partsOf(box), document.documentElement.dataset.again !== undefined, drawn); s.load(loaded.current); story.current = s; return () => { s.stop(); story.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once: the story is told a single time
  }, []);
  useEffect(() => () => { tl.current?.kill(); sim.destroy(); }, [sim]);
  const onLoad = useCallback((v: number) => { loaded.current = v; onStep(v); story.current?.load(v); if (v >= 1 && told && state.current === "story") { sim.gather(); go("people"); gsap.to([canvas.current, ui.current, words.current], { autoAlpha: 1, duration: 0.45, ease: "sine.inOut" }); } }, [told, sim, go, onStep]);

  // ---------- every frame: names under the people ----------
  const onFrame = useCallback((dt: number) => {
    const p = state.current; if (p === "gone") return; if (p !== "story") sim.update(dt); if (p !== "people") return;
    const f = sim.f, wide = 0.94 * shot.u, tall = TALL * COS * shot.u, X = (x: number) => shot.sx + (x - shot.x) * shot.u, Y = (z: number) => shot.sy + (z - shot.z) * SIN * shot.u;
    const act = sim.active(), light = glow.current;
    // who is meant: the sentence below, and the light on the ground follow the same person
    if (act !== shown.current) {
      shown.current = act; const p = sentence.current, a = AUDIENCES[act], word = p?.querySelector<HTMLElement>("[data-word]"), art = p?.querySelector("[data-art]");
      if (word && art) { gsap.killTweensOf(word); if (a) { art.textContent = a.id === "other" ? "I'm" : /^[aeiou]/i.test(a.label) ? "I'm an" : "I'm a"; word.textContent = a.label.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()); word.style.color = a.accent; gsap.fromTo(word, { clipPath: "inset(-20% 100% -20% -5%)", opacity: 1 }, { clipPath: "inset(-20% -5% -20% -5%)", duration: 0.55, ease: "power1.inOut" }); } else gsap.to(word, { opacity: 0, duration: 0.25 }); }
      if (light) { if (a) light.style.setProperty("--c", a.accent); light.style.opacity = a ? "1" : "0"; }
    }
    if (light && act >= 0) { const o = sim.walkers[act], r = 1.35 * shot.u; light.style.width = `${(2 * r).toFixed(0)}px`; light.style.height = `${(2 * r * SIN).toFixed(0)}px`; light.style.transform = `translate(${(X(o.x) - r).toFixed(1)}px,${(Y(o.z) - r * SIN).toFixed(1)}px)`; }
    if (sim.wants >= 0 && !sim.walkers[sim.wants].ready) live.current?.need(sim.wants);
    // what they say: two conversations at most, and the one who has stepped forward. A line never leaves the screen and never lies over another one
    const taken: { l: number; t: number; r: number; b: number }[] = [], hit = (q: { l: number; t: number; r: number; b: number }) => taken.some((k) => q.l < k.r && q.r > k.l && q.t < k.b && q.b > k.t), askingNow = sim.ask?.there ? sim.ask.w : null;
    const talk = [askingNow && { w: askingNow, text: `${AUDIENCES[askingNow.i].id === "other" ? "Another business" : AUDIENCES[askingNow.i].label}` }, ...sim.talks.map((k) => k.say)];
    for (let k = 0; k < 3; k++) {
      const el = says.current[k], m = talk[k]; if (!el) continue; if (!m) { if (el.dataset.on !== "false") el.dataset.on = "false"; continue; } const p = el.querySelector("p")!; if (p.textContent !== m.text) { p.textContent = m.text; if (!k) yes.current = m.w.i; el.dataset.w = ""; }
      if (!el.dataset.w) { el.dataset.w = String(el.offsetWidth); el.dataset.h = String(el.offsetHeight); } const bw = +el.dataset.w!, bh = +el.dataset.h!, x = X(m.w.x), l = Math.max(8, Math.min(f.w - bw - 8, x - bw / 2)), t = Math.max(60, Y(m.w.z) - tall * m.w.grow - bh - 12), q = { l, t, r: l + bw, b: t + bh }, see = String(!hit(q)); if (see === "true") taken.push(q);
      if (el.dataset.on !== see) el.dataset.on = see; el.style.transform = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`; el.style.setProperty("--tip", `${Math.max(16, Math.min(bw - 16, x - l)).toFixed(0)}px`);
    }
    for (const o of sim.walkers) {
      const b = spots.current[o.i]; if (!b) continue; const on = o.mode !== "off"; if ((b.style.display === "none") === on) b.style.display = on ? "flex" : "none"; if (!on) continue;
      const x = X(o.x), y = Y(o.z), touch = Math.max(64, wide * 1.3, f.names[o.i]), name = b.firstChild as HTMLElement, z = String(Math.round(y)), half = f.names[o.i] / 2; if (b.style.zIndex !== z) b.style.zIndex = z;
      // a name rests while somebody passes in front of it
      const hide = sim.walkers.some((q) => q !== o && q.mode !== "off" && q.z > o.z && Math.abs(X(q.x) - x) < half * 0.55 + wide * 0.22 && Y(q.z) - tall * 0.9 < y + f.label * 0.5) || sim.walkers.some((q) => q.i < o.i && q.mode !== "off" && Math.abs(X(q.x) - x) < half + f.names[q.i] / 2 && Math.abs(Y(q.z) - y) < f.label + 2), see = hide || hit({ l: x - half, r: x + half, t: y + 2, b: y + f.label }) ? "0" : "1"; if (name.style.opacity !== see) name.style.opacity = see;
      b.style.width = `${touch.toFixed(0)}px`; b.style.height = `${(tall + f.label + 12).toFixed(0)}px`; b.style.transform = `translate(${(x - touch / 2).toFixed(1)}px,${(y - tall - 8).toFixed(1)}px)`;
    }
    if (wish.current >= 0 && sim.walkers[wish.current].ready) { const i = wish.current; wish.current = -1; fly.current(i); }
  }, [shot, sim]);
  const leaving = useRef(onGone); useEffect(() => { leaving.current = onGone; });

  // the colour covers everything and the hero has drawn the same person: now it clears
  const landed = useRef(false), clear = useRef<(() => void) | null>(null), late = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { landed.current = guest === "landed"; if (landed.current) clear.current?.(); }, [guest]); useEffect(() => () => { clearTimeout(late.current); linkStage({ guest: "" }); }, []);

  // ---------- choosing ----------
  const enter = useCallback((i: number) => {
    if (state.current !== "people") return; const w = sim.walkers[i], id = AUDIENCES[i].id, f = flood.current; if (!f) return; setList(false);
    if (!w.ready) { live.current?.need(i); wish.current = i; return; } // the drawing of this person is a moment away
    tl.current?.kill(); onTold(); gsap.killTweensOf(shot); if (w.mode === "off") { w.x = 0; w.z = sim.f.home; w.yaw = 0; w.show = 0; }
    const sx = shot.sx + (w.x - shot.x) * shot.u, sy = shot.sy + (w.z - shot.z) * SIN * shot.u; Object.assign(shot, { sx, sy, x: w.x, z: w.z, rest: 1 }); gsap.killTweensOf(w.pose); sim.choose(i); prepare(id, heroFine(env.low)); go("going"); if (path !== "/") router.push("/");
    linkStage({ guest: "flying" }); chooseAudience(id, false); window.scrollTo(0, 0); // the page behind takes this person's colour, and the hero prepares them
    const p = w.pose, far = Math.hypot(innerWidth, innerHeight), a = { r: 0 }; f.style.background = AUDIENCES[i].accent; const disc = () => { f.style.clipPath = `circle(${a.r.toFixed(1)}px at ${sx.toFixed(1)}px ${sy.toFixed(1)}px)`; };
    disc(); f.style.zIndex = "3"; const clearing = () => { const to = landing(); gsap.set(canvas.current, { autoAlpha: 0 }); arriveQuickly(); chooseAudience(id); setGate(false); linkStage({ guest: "" }); window.scrollTo(0, 0); go("gone"); const done = () => leaving.current();
      if (to) { const r = Math.hypot(Math.max(to.x, innerWidth - to.x), Math.max(to.y, innerHeight - to.y)), s = { r }, clip = () => { f.style.clipPath = `circle(${s.r.toFixed(1)}px at ${to.x.toFixed(1)}px ${to.y.toFixed(1)}px)`; }; clip(); tl.current = gsap.timeline({ onComplete: done }).to(s, { r: 11, duration: 0.7, ease: "power3.inOut", onUpdate: clip }).to(s, { r: 0, duration: 0.16, ease: "power2.in", onUpdate: clip }); return; } // the colour goes into the tip of the marker
      tl.current = gsap.fromTo(f, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.6, ease: "power3.inOut", onComplete: done }); };
    clear.current = null; late.current = setTimeout(() => clear.current?.(), 3500); // a very slow computer: the hero shows its words first
    tl.current = gsap.timeline()
      .to([ui.current, words.current], { autoAlpha: 0, duration: 0.22, ease: "sine.out" }, 0).to(shot, { rest: 0, duration: 0.3, ease: "sine.inOut" }, 0)
      .to(p, { prop: 0, squash: 0.1, smile: 0.9, talk: 0, shut: 0, duration: 0.13, ease: "sine.out" }, 0).to(p, { squash: -0.06, duration: 0.18, ease: "sine.inOut" }, 0.13).to(p, { jump: 0.3, duration: 0.24, ease: "sine.out" }, 0.15).to(p, { jump: 0, duration: 0.3, ease: "sine.in" }, 0.4)
      .set(f, { visibility: "visible" }, 0.16).to(a, { r: far, duration: 0.5, ease: "power2.in", onUpdate: disc }, 0.16)
      .call(() => { setRun(false); clear.current = () => { clear.current = null; clearTimeout(late.current); clearing(); }; if (landed.current) clear.current(); }, [], 0.7);
  }, [env.low, go, onTold, path, router, shot, sim]);
  const fly = useRef(enter); useEffect(() => { fly.current = enter; });
  const skip = useCallback(() => { if (state.current !== "people") return; tl.current?.kill(); go("gone"); onTold(); arriveQuickly(); tl.current = gsap.to([canvas.current, ui.current, words.current], { autoAlpha: 0, duration: 0.35, ease: "sine.inOut", onComplete: () => leaving.current() }); chooseAudience(null); setGate(false); window.scrollTo(0, 0); }, [go, onTold]);
  useEffect(() => { onSkip(skip); return () => onSkip(null); }, [onSkip, skip]);
  // ---------- the window ----------
  useEffect(() => { const f = () => { const h = document.hidden; setRun(!h && state.current !== "gone"); tl.current?.paused(h); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  useEffect(() => { const f = () => { const p = state.current; if (p === "story") { sim.f = ground(); if (!told) { sim.line(FOUR, GAP); Object.assign(shot, aim("line")); story.current?.layout(); } else Object.assign(shot, aim("life")); } else if (p === "people") { gsap.killTweensOf(shot); sim.resize(ground()); Object.assign(shot, aim("life")); } }; window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [aim, ground, shot, sim, told]);
  useEffect(() => { const el = canvas.current, lost = () => { if (state.current !== "gone") onFail(); }; el?.addEventListener("webglcontextlost", lost, true); return () => el?.removeEventListener("webglcontextlost", lost, true); }, [onFail]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key !== "Escape" || state.current !== "people") return; if (list) { setList(false); all.current?.focus(); } else skip(); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [list, skip]);

  const hold = (i: number) => { clearTimeout(later.current); if (state.current === "people" && !list) sim.hold(i); };
  const release = (i: number) => { clearTimeout(later.current); later.current = setTimeout(() => { if (sim.held === i) sim.hold(-1); }, 180); };
  /** Arrow keys: the next person to the left or right, or further to the back or front. */
  const step = (e: React.KeyboardEvent) => {
    const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!d || list) return; e.preventDefault(); const at = spots.current.indexOf(document.activeElement as HTMLButtonElement), me = sim.walkers[at], all = sim.on();
    const far = (o: typeof all[number]) => { const x = (o.x - me.x) * sim.f.u, y = (o.z - me.z) * SIN * sim.f.u, on = x * d[0] + y * d[1]; return on > 4 ? on + Math.abs(x * d[1] + y * d[0]) * 1.6 : 1e6 + on; }; // nobody further that way: start again at the other end
    const next = me && me.mode !== "off" ? all.filter((o) => o !== me).sort((a, b) => far(a) - far(b))[0] : all.sort((a, b) => a.x - b.x)[0]; if (next) spots.current[next.i]?.focus({ preventScroll: true });
  };
  const keys = useRef(step); useEffect(() => { keys.current = step; });
  useEffect(() => { const f = (e: KeyboardEvent) => { if (state.current === "people" && e.key.startsWith("Arrow")) keys.current(e as unknown as React.KeyboardEvent); }; document.addEventListener("keydown", f); return () => { document.removeEventListener("keydown", f); clearTimeout(later.current); }; }, []);
  const yesMe = useCallback(() => { if (yes.current >= 0) enter(yes.current); }, [enter]);
  const mouse = (e: React.PointerEvent) => e.pointerType === "mouse";
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="stage-title" inert={phase === "gone"} className={`stage fixed inset-0 z-[80] overflow-hidden text-[#111111] ${phase === "gone" ? "pointer-events-none" : ""}`}>
      <div ref={words} className="invisible absolute inset-0 opacity-0">
        <h2 id="stage-title" ref={title} tabIndex={-1} className="stage-title !outline-none"><span>Who are </span><span>you?</span></h2>
        <div ref={glow} aria-hidden className="stage-glow" />
      </div>
      <div ref={flood} aria-hidden className="invisible absolute inset-0" />
      <div ref={canvas} aria-hidden className="absolute inset-0 opacity-0"><Guard onFail={onFail}><StageCanvas sim={sim} shot={shot} tier={tier} awake={awake} open={phase === "people"} run={run} onLive={(l) => { live.current = l; }} onLoad={onLoad} onFrame={onFrame} /></Guard></div>
      <div ref={ui} className="invisible absolute inset-0 opacity-0">
        <div className="absolute inset-0 isolate">{AUDIENCES.map((a, i) => (
          <button key={a.id} ref={(b) => { spots.current[i] = b; }} type="button" style={{ display: "none" }} onClick={() => enter(i)} onPointerMove={(e) => { if (mouse(e) && (e.movementX || e.movementY)) { if (sim.held !== i) hold(i); else clearTimeout(later.current); } }} onPointerLeave={(e) => { if (mouse(e)) release(i); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) hold(i); }} onBlur={() => release(i)} className="absolute left-0 top-0 cursor-pointer flex-col items-center justify-end rounded-3xl pb-1 !outline-offset-0">
            <span className="stage-name">{a.label}</span>
          </button>
        ))}</div>
        <div className="stage-say"><p ref={sentence} aria-hidden><span data-art>I&apos;m a</span> <span className="stage-blank"><span data-word /></span></p><p>Pick the one most like you. Your website changes colour to match.</p></div>
        <button ref={all} type="button" aria-expanded={list} onClick={() => { setList((v) => !v); sim.hold(-1); }} className="absolute left-3 top-3 z-[3] min-h-11 rounded-full bg-[#111111] px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#3A3834]">{list ? "Close" : `See all ${AUDIENCES.length}`}</button>
        {!list && <Bubbles says={says} kept={(v) => { sim.kept = v; }} onYes={yesMe} />}
        {list && <div className="absolute inset-0 z-[2] overflow-y-auto bg-[var(--ground)] px-4 pb-10 pt-[72px] sm:px-8"><PeopleList onPick={enter} /></div>}
      </div>
    </div>, document.body);
}
