import gsap from "gsap";
import type { Draggable as Drag } from "gsap/Draggable";
import { STICKERS } from "./plan";
import { anywhere, bounce, halfOf, nearest, unbounce, type Box, type Half, type Spot } from "./room";
import { peel } from "./StickerFace";

export type Loose = { /** how many are off the hand, or on their way */ count: () => number; /** by keyboard: off to a random place, or back */ toggle: (i: number) => void; /** every sticker flies home; `fast` when the page is moving on */ home: (fast: boolean, done?: () => void) => void; /** the corner of a sticker, 0 flat to 1 */ fold: (i: number, k: number) => void; /** all seven are on the hand: show how it works, once */ hint: (on: boolean) => void; kill: () => void };
type Ask = { /** no spin, no bounce */ calm: boolean; /** has this sticker landed, and is it at rest */ ready: (i: number) => boolean; count: (n: number) => void };

/** Below this speed (pixels a second) a sticker is put down, above it is thrown. */
const THROW = 420, POP = 30;

/** Lets the stickers be pulled off the hand. Every sticker on the hand (.st) has a loose twin (.lo) in a layer over the whole stage; only one of the two is ever seen. */
export async function letLoose(el: HTMLElement, ask: Ask): Promise<Loose> {
  const [{ Draggable }, { InertiaPlugin }] = await Promise.all([import("gsap/Draggable"), import("gsap/InertiaPlugin")]); gsap.registerPlugin(Draggable, InertiaPlugin);
  const { calm } = ask, q = gsap.utils.selector(el), stage = q(".hand-stage")[0] as HTMLElement, tilt = q(".hand-tilt")[0], hey = q(".hand-hey")[0], tag = q(".hand-peel")[0], st = q(".st") as HTMLElement[], lo = q(".lo") as HTMLElement[];
  const faces = st.map((s, i) => [s, lo[i]].map((e) => e.querySelector<SVGSVGElement>(".st-svg[data-peel]")!));
  // one plain object for the look of every loose sticker, and one place that draws it
  const all = lo.map((e, i) => ({ i, e, st: st[i], skin: e.querySelector<HTMLElement>(".lo-in")!, shade: e.querySelector<HTMLElement>(".lo-shade")!, off: false, held: false, popped: false, going: false, w: 0, h: 0, v: { ox: 0, oy: 0, size: 1, pull: 0, way: 0, turn: STICKERS[i].tilt, lift: 0, fold: 0 }, rest: STICKERS[i].tilt, fly: null as gsap.core.Animation | null }));
  type One = (typeof all)[number];
  let top = 1, wasFull = false, hinted = false, hintOn = false, dead = false, returning: (() => void)[] | null = null;
  const draw = (o: One) => { const { ox, oy, size, pull, way, turn, lift } = o.v; o.skin.style.transform = `translate(${ox.toFixed(2)}px,${oy.toFixed(2)}px) rotate(${way.toFixed(2)}deg) scale(${(size * (1 + pull)).toFixed(4)},${(size * (1 - pull * 0.45)).toFixed(4)}) rotate(${(turn - way).toFixed(2)}deg)`; o.shade.style.opacity = lift.toFixed(3); };
  const fold = (i: number, k: number) => { all[i].v.fold = k; faces[i].forEach((f) => peel(f, k)); };
  const to = (o: One, vars: gsap.TweenVars) => gsap.to(o.v, { ...vars, overwrite: "auto", onUpdate: () => draw(o) });
  const place = (o: One, p: Spot) => gsap.set(o.e, { x: p.x, y: p.y }), here = (o: One): Spot => ({ x: Number(gsap.getProperty(o.e, "x")), y: Number(gsap.getProperty(o.e, "y")) });

  // ---------- the room there is ----------
  const from = () => stage.getBoundingClientRect(), boxOf = (r: DOMRect, s: DOMRect, m = 0): Box => ({ l: r.left - s.left - m, t: r.top - s.top - m, r: r.right - s.left + m, b: r.bottom - s.top + m });
  const homeOf = (o: One): Spot => { const s = from(), r = o.st.getBoundingClientRect(); return { x: (r.left + r.right) / 2 - s.left, y: (r.top + r.bottom) / 2 - s.top }; };
  const area = (): Box => ({ l: 6, t: (parseFloat(getComputedStyle(el).getPropertyValue("--bar")) || 74) + 4, r: stage.offsetWidth - 6, b: stage.offsetHeight - 6 });
  const halfFor = (o: One, turn = o.rest): Half => halfOf(o.w, o.h, turn, o.w * 0.03);
  /** The texts, links and bubbles, which are never covered. The texts of all seven steps count, so the next step is free too. */
  const keep = (): Box[] => { const s = from(), out: Box[] = [], range = document.createRange(); for (const e of q(".hand-text h2,.hand-no,.hand-step h3,.hand-short") as HTMLElement[]) { range.selectNodeContents(e); const words = range.getBoundingClientRect(), box = e.getBoundingClientRect(); if (box.height) out.push({ l: box.left - s.left - 8, r: box.left - s.left + words.width + 12, t: box.top - s.top - 6, b: box.bottom - s.top + 6 }); }
    for (const e of q(".hand-link,.hand-start,.hand-back") as HTMLElement[]) out.push(boxOf(e.getBoundingClientRect(), s, 8));
    const say = q(".hand-hey-in")[0]?.getBoundingClientRect(); if (say) out.push(boxOf(say, s, 6)); return out; };
  const others = (o: One): Box[] => { const s = from(); return all.filter((x) => x !== o).map((x) => boxOf((x.off ? x.skin : x.st).getBoundingClientRect(), s)); };

  // ---------- off the hand and on again ----------
  const tell = () => { const n = all.filter((o) => o.off).length; ask.count(n); if (n === 7 && !wasFull) { wasFull = true; if (!calm) gsap.timeline().to(tilt, { rotation: -7, duration: 0.2, ease: "sine.inOut" }).to(tilt, { rotation: 6, duration: 0.26, ease: "sine.inOut" }).to(tilt, { rotation: -5, duration: 0.26, ease: "sine.inOut" }).to(tilt, { rotation: 0, duration: 0.3, ease: "sine.inOut" }); el.dataset.hey = ""; gsap.fromTo(hey, { scale: calm ? 1 : 0 }, { scale: 1, duration: calm ? 0 : 0.4, ease: "back.out(2)", overwrite: true }); } else if (n < 7 && wasFull) { wasFull = false; gsap.to(hey, { scale: 0, duration: calm ? 0 : 0.18, overwrite: true, onComplete: () => { delete el.dataset.hey; } }); } };
  const twitch = (o: One, k = 1) => { if (calm) return; const side = STICKERS[o.i].x < 46 ? -1 : 1; gsap.timeline().to(tilt, { rotation: side * 1.8 * k, y: -5 * k, duration: 0.08, ease: "sine.out" }).to(tilt, { rotation: 0, y: 0, duration: 0.45, ease: "elastic.out(1.1,.45)" }); };
  /** The loose twin takes the place of the sticker on the hand. */
  const swap = (o: One) => { if (o.off) return; o.off = true; o.w = o.st.offsetWidth; o.h = o.st.offsetHeight; o.e.style.width = `${o.w}px`; o.e.style.height = `${o.h}px`; o.rest = o.v.turn = STICKERS[o.i].tilt; Object.assign(o.v, { ox: 0, oy: 0, size: 1, pull: 0, way: 0, lift: 0 }); draw(o); place(o, homeOf(o)); o.e.style.zIndex = String(++top); o.e.dataset.on = "true"; o.st.dataset.off = "true"; o.st.setAttribute("aria-pressed", "true"); hide(); };
  const stop = (o: One) => { o.fly?.kill(); o.fly = null; o.going = false; };
  const attach = (o: One) => { stop(o); gsap.killTweensOf(o.v); o.off = o.popped = o.held = false; Object.assign(o.v, { ox: 0, oy: 0, size: 1, pull: 0, lift: 0, turn: STICKERS[o.i].tilt }); draw(o); delete o.e.dataset.on; delete o.st.dataset.off; o.st.setAttribute("aria-pressed", "false"); fold(o.i, 0); tell(); };
  /** One flies home. The hand may be moving, so the way is always towards where the place is now. */
  const goHome = (o: One, time: number, delay = 0, end?: () => void) => {
    stop(o); o.going = true; o.held = false; const a = here(o), k = { t: 0 }, spin = calm ? STICKERS[o.i].tilt : o.v.turn > 0 ? 360 + STICKERS[o.i].tilt : -360 + STICKERS[o.i].tilt, far = Math.hypot(homeOf(o).x - a.x, homeOf(o).y - a.y), arc = calm ? 0 : Math.min(90, far * 0.22);
    if (!o.popped) { a.x += o.v.ox; a.y += o.v.oy; Object.assign(o.v, { ox: 0, oy: 0 }); }
    to(o, { size: 1, pull: 0, lift: 0, turn: far > 160 && time > 0.3 ? spin : STICKERS[o.i].tilt, duration: time, delay, ease: "power2.inOut" }); gsap.to(o.v, { fold: 0, duration: 0.2, delay, onUpdate: () => fold(o.i, o.v.fold) });
    o.fly = gsap.to(k, { t: 1, duration: time, delay, ease: calm ? "power1.inOut" : "power2.inOut", onUpdate: () => { const h = homeOf(o); place(o, { x: a.x + (h.x - a.x) * k.t, y: a.y + (h.y - a.y) * k.t - Math.sin(k.t * Math.PI) * arc }); }, onComplete: () => { attach(o); if (time > 0.25) twitch(o, 0.6); end?.(); } });
  };
  /** A small slap, and it stays. */
  const stick = (o: One) => { o.going = false; if (calm) { Object.assign(o.v, { size: 1, lift: 0, pull: 0, ox: 0, oy: 0 }); draw(o); return; } gsap.killTweensOf(o.v); gsap.timeline({ onUpdate: () => draw(o) }).to(o.v, { size: 0.93, lift: 0, turn: o.rest, ox: 0, oy: 0, pull: 0, duration: 0.1, ease: "power2.in" }).to(o.v, { size: 1, duration: 0.32, ease: "back.out(2.6)" }); gsap.fromTo(o.v, { fold: Math.max(o.v.fold, 0.3) }, { fold: 0, duration: 0.3, onUpdate: () => fold(o.i, o.v.fold) }); };
  const newRest = (o: One) => { if (!calm) o.rest = gsap.utils.random(-13, 13); };
  /** Glides to a clear place and turns back at the edges on the way. */
  const glide = (o: One, end: Spot, v: { x: number; y: number }, via: Spot) => {
    stop(o); o.going = true; const s = halfFor(o, 16), a = area(), p = here(o), way = { x: p.x, y: p.y }, X: [number, number] = [a.l + s.w, a.r - s.w], Y: [number, number] = [a.t + s.h, a.b - s.h], ex = unbounce(end.x, via.x, ...X), ey = unbounce(end.y, via.y, ...Y), far = Math.hypot(ex - p.x, ey - p.y), speed = Math.hypot(v.x, v.y);
    if (calm) { o.fly = gsap.to(o.e, { x: end.x, y: end.y, duration: 0.3, ease: "power2.out", onComplete: () => stick(o) }); return; }
    const spin = Math.max(-1, Math.min(1, v.x / 1400)) * 150; let last = 0; to(o, { size: 1.08, lift: 1, pull: 0, ox: 0, oy: 0, turn: o.rest + spin * 0.12, duration: Math.max(0.5, Math.min(1.3, far / Math.max(400, speed) * 2.6)), ease: "power2.out" });
    o.fly = gsap.to(way, { inertia: { x: { velocity: v.x, end: ex }, y: { velocity: v.y, end: ey }, duration: { min: 0.45, max: 1.3 } }, onUpdate: () => { const x = bounce(way.x, ...X), y = bounce(way.y, ...Y); place(o, { x, y }); const walls = Math.floor((way.x - X[0]) / (X[1] - X[0])) + 1000 * Math.floor((way.y - Y[0]) / (Y[1] - Y[0])); if (last && walls !== last) gsap.fromTo(o.v, { size: 1 }, { size: 1.08, duration: 0.3, ease: "back.out(2)" }); last = walls || 1e-9; }, onComplete: () => { place(o, end); stick(o); } });
  };

  // ---------- the hint, once ----------
  let later: gsap.core.Tween | null = null;
  const hide = () => { hinted = true; later?.kill(); if (hintOn) { hintOn = false; gsap.to(tag, { scale: 0, duration: calm ? 0 : 0.16, overwrite: true }); } };
  const hint = (on: boolean) => { if (!on) { later?.kill(); later = null; if (hintOn) { hintOn = false; gsap.to(tag, { scale: 0, duration: 0.12, overwrite: true }); } return; } if (hinted || hintOn || later) return; later = gsap.delayedCall(calm ? 0.1 : 1.5, () => { later = null; hintOn = true; gsap.fromTo(tag, { scale: calm ? 1 : 0 }, { scale: 1, duration: calm ? 0 : 0.36, ease: "back.out(2)", overwrite: true }); const j = st[4].querySelector(".st-jump"); if (!calm) gsap.timeline().to(j, { rotation: -9, duration: 0.09 }).to(j, { rotation: 8, duration: 0.12 }).to(j, { rotation: -6, duration: 0.12 }).to(j, { rotation: 4, duration: 0.11 }).to(j, { rotation: 0, duration: 0.14 }); }); };

  // ---------- dragging ----------
  const drags: Drag[] = all.map((o) => {
    let grip = { x: 0, y: 0 }, lean: gsap.core.Tween | null = null; const soft = (v: number, a: number, b: number) => (v < a ? a - (a - v) * 0.12 : v > b ? b + (v - b) * 0.12 : v);
    const edge = (axis: "x" | "y") => (v: number) => { if (!o.popped) return v; const s = halfFor(o, 12), a = area(); return axis === "x" ? soft(v, a.l + s.w, a.r - s.w) : soft(v, a.t + s.h, a.b - s.h); };
    InertiaPlugin.track(o.e, "x,y");
    return Draggable.create(o.e, {
      type: "x,y", trigger: [o.st, o.e], dragClickables: true, minimumMovement: 5, zIndexBoost: false, allowContextMenu: true, cursor: "grab", activeCursor: "grabbing", liveSnap: { x: edge("x"), y: edge("y") },
      onPressInit() { if (o.off) { stop(o); if (o.popped) { gsap.killTweensOf(o.v); o.e.style.zIndex = String(++top); } } else if (ask.ready(o.i)) { o.w = o.st.offsetWidth; o.h = o.st.offsetHeight; place(o, homeOf(o)); } },
      onDragStart() { if (returning || (!o.off && !ask.ready(o.i))) { this.endDrag(this.pointerEvent); return; } o.held = true; swap(o); grip = { x: this.startX, y: this.startY }; el.dataset.drag = ""; if (o.popped) to(o, { size: calm ? 1 : 1.08, lift: 1, duration: 0.18, ease: "power2.out" }); },
      onDrag() {
        if (!o.held) return; const dx = this.x - grip.x, dy = this.y - grip.y, d = Math.hypot(dx, dy);
        if (!o.popped) { // still sticking: it follows only a little, and stretches
          const need = Math.max(POP, o.w * 0.24), k = Math.min(1, d / need); if (k < 1 && !calm) { Object.assign(o.v, { ox: -dx * 0.68, oy: -dy * 0.68, pull: k * 0.13, way: (Math.atan2(dy, dx) * 180) / Math.PI }); draw(o); fold(o.i, 0.3 + k * 0.45); return; }
          o.popped = true; tell(); twitch(o); o.v.way = 0; to(o, { ox: 0, oy: 0, pull: 0, size: calm ? 1 : 1.08, lift: 1, duration: calm ? 0 : 0.26, ease: "back.out(2)" }); gsap.to(o.v, { fold: 0, duration: calm ? 0 : 0.28, onUpdate: () => fold(o.i, o.v.fold) });
        }
        if (!calm) { lean?.kill(); gsap.to(o.v, { turn: Math.max(-20, Math.min(20, o.rest * 0.4 + this.deltaX * 1.5)), duration: 0.22, ease: "power2.out", overwrite: "auto", onUpdate: () => draw(o) }); lean = gsap.delayedCall(0.09, () => { gsap.to(o.v, { turn: o.rest * 0.4, duration: 0.4, ease: "power2.out", overwrite: "auto", onUpdate: () => draw(o) }); }); }
      },
      onDragEnd() {
        delete el.dataset.drag; lean?.kill(); if (!o.held) return; o.held = false; if (!o.popped) { goHome(o, calm ? 0 : 0.2); return; }
        const p = here(o), h = homeOf(o), vx = InertiaPlugin.getVelocity(o.e, "x"), vy = InertiaPlugin.getVelocity(o.e, "y"), speed = Math.hypot(vx, vy);
        if (speed < THROW) { if (Math.hypot(p.x - h.x, p.y - h.y) < Math.max(34, o.w * 0.42)) { goHome(o, calm ? 0.1 : 0.18); return; }
          newRest(o); const s = halfFor(o), to_ = nearest(p, s, area(), keep()); if (!to_) { goHome(o, 0.4); return; } if (Math.hypot(to_.x - p.x, to_.y - p.y) < 3) { place(o, to_); stick(o); } else { o.going = true; o.fly = gsap.to(o.e, { x: to_.x, y: to_.y, duration: 0.32, ease: "power2.inOut", onComplete: () => stick(o) }); } return; }
        newRest(o); const s = halfFor(o), a = area(), via = { x: p.x + vx * 0.32, y: p.y + vy * 0.32 }, down = { x: bounce(via.x, a.l + s.w, a.r - s.w), y: bounce(via.y, a.t + s.h, a.b - s.h) }, end = anywhere(s, a, keep(), others(o), Math.random, down, Math.min(170, stage.offsetWidth * 0.2)); if (!end) goHome(o, 0.5); else glide(o, end, { x: vx, y: vy }, via);
      },
    })[0];
  });
  const toggle = (i: number) => { const o = all[i]; if (returning || o.held) return; if (o.off) { goHome(o, calm ? 0.2 : 0.55); return; } if (!ask.ready(i)) return; swap(o); o.popped = true; twitch(o); newRest(o); const s = halfFor(o), end = anywhere(s, area(), keep(), others(o), Math.random); tell(); if (!end) { goHome(o, 0.2); return; } const p = here(o); if (calm) { o.fly = gsap.to(o.e, { x: end.x, y: end.y, duration: 0.25, onComplete: () => stick(o) }); return; } o.going = true; to(o, { size: 1.08, lift: 1, turn: o.rest, duration: 0.5, ease: "power2.out" }); const k = { t: 0 }; o.fly = gsap.to(k, { t: 1, duration: 0.6, ease: "power2.inOut", onUpdate: () => place(o, { x: p.x + (end.x - p.x) * k.t, y: p.y + (end.y - p.y) * k.t - Math.sin(k.t * Math.PI) * 60 }), onComplete: () => stick(o) }); };
  const home = (fast: boolean, done?: () => void) => {
    if (returning) { if (done) returning.push(done); return; } const off = all.filter((o) => o.off).sort((a, b) => a.i - b.i); if (!off.length) { done?.(); return; }
    returning = done ? [done] : []; drags.forEach((d) => { if (d.isDragging) d.endDrag(d.pointerEvent); }); off.forEach(stop); let left = off.length; const end = () => { if (--left) return; const after = returning; returning = null; after?.forEach((f) => f()); };
    off.forEach((o, n) => goHome(o, fast ? 0.24 : calm ? 0.2 : 0.55, fast ? n * 0.02 : n * 0.13, end));
  };
  // gone from the screen: everything is back at once
  const eye = new IntersectionObserver(([e]) => { if (e.isIntersecting || !all.some((o) => o.off)) return; const after = returning; returning = null; drags.forEach((d) => { if (d.isDragging) d.endDrag(d.pointerEvent); }); all.filter((o) => o.off).forEach(attach); after?.forEach((f) => f()); }); eye.observe(stage);
  // another size of window: loose stickers keep their part of the stage
  let was = { w: stage.offsetWidth, h: stage.offsetHeight }; const fit = new ResizeObserver(() => { const w = stage.offsetWidth, h = stage.offsetHeight; if (dead || (w === was.w && h === was.h)) return; const kw = w / was.w, kh = h / was.h; was = { w, h }; for (const o of all) if (o.off && !o.held) { const flying = o.going; stop(o); o.w = o.st.offsetWidth; o.h = o.st.offsetHeight; o.e.style.width = `${o.w}px`; o.e.style.height = `${o.h}px`; const p = here(o), end = nearest({ x: p.x * kw, y: p.y * kh }, halfFor(o), area(), keep()); if (!end) attach(o); else { place(o, end); if (flying) stick(o); } } }); fit.observe(stage);
  st.forEach((s) => s.setAttribute("aria-pressed", "false"));
  return { count: () => all.filter((o) => o.off).length, toggle, home, fold, hint, kill: () => { dead = true; returning = null; eye.disconnect(); fit.disconnect(); later?.kill(); drags.forEach((d) => d.kill()); all.forEach((o) => { stop(o); gsap.killTweensOf([o.v, o.e]); InertiaPlugin.untrack(o.e); delete o.e.dataset.on; delete o.st.dataset.off; o.st.removeAttribute("aria-pressed"); faces[o.i].forEach((f) => peel(f, 0)); }); gsap.killTweensOf([tilt, hey, tag]); gsap.set([tilt, hey, tag], { clearProps: "all" }); delete el.dataset.hey; delete el.dataset.drag; ask.count(0); } };
}
