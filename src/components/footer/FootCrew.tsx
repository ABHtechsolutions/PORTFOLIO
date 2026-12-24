"use client";
import dynamic from "next/dynamic";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject } from "react";
import gsap from "gsap";
import { Guard, useOnScreen } from "@/components/characters/Figure";
import { useAudience, useGateOpen } from "@/lib/audience";
import { isShoot, useGfx } from "@/lib/gfx";
import type { Mood } from "./FootCanvas";
import { castFor, MIDDLE, NARROW, SLOTS, TRIO, WIDE, type SlotId } from "./friends";

const FootCanvas = dynamic(() => import("./FootCanvas"), { ssr: false });
export type CrewHandle = { button: (on: boolean) => void; up: () => void };
/** Where three people stand in the narrower picture for phones, in percent. */
const PLACES: Partial<Record<SlotId, [number, number, number, number]>> = { shop: [6, 8, 26, 90], point: [36, 16, 26, 82], student: [66, 42, 32, 56] };

/** The group in the footer. Phones, reduced motion and devices without 3D get a ready-made picture of the same people in the same places. */
export const FootCrew = forwardRef<CrewHandle, { target: RefObject<HTMLElement | null> }>(function FootCrew({ target }, ref) {
  const who = useAudience(), env = useGfx(), gate = useGateOpen(), cast = useMemo(() => castFor(who?.id), [who?.id]), box = useRef<HTMLDivElement>(null), { on } = useOnScreen(box, "0px"), { seen } = useOnScreen(box, "700px"), quiet = useRef(0), [say, setSay] = useState<SlotId | "">(""), [small, setSmall] = useState(false), [drawn, setDrawn] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => { const mq = matchMedia("(max-width: 699px)"), f = () => setSmall(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);
  const [mood] = useState<Mood>(() => ({ drop: { chef: 1, shop: 1, point: 1, student: 1, rest: 1 }, lift: 0, wave: "", button: false, up: false, aim: { x: -0.4, y: 3 } })), [shoot] = useState(isShoot);
  const live = shoot || (!!env?.gl && !env.still && !small && !failed), arrived = useRef(false);
  /** Where the main button is, in the units of the 3D world. */
  const aim = useCallback(() => { const b = target.current?.getBoundingClientRect(), r = box.current?.getBoundingClientRect(); if (!b || !r?.width) return; const u = r.width / (small ? NARROW : WIDE); mood.aim = { x: (b.left + b.width / 2 - r.left - r.width / 2) / u + (small ? MIDDLE : 0), y: (r.bottom - b.bottom) / u - 0.1 }; }, [mood, target, small]);
  useEffect(() => { aim(); const ro = new ResizeObserver(aim); if (box.current) ro.observe(box.current); void document.fonts.ready.then(aim); return () => ro.disconnect(); }, [aim, live]);
  // one by one they drop or slide in, settle, and the pointing arm comes up last
  useEffect(() => {
    if (!live || !drawn || !on || arrived.current) return; arrived.current = true; aim(); if (shoot) { Object.assign(mood.drop, { chef: 0, shop: 0, point: 0, student: 0, rest: 0 }); mood.lift = 1; return; }
    const t = gsap.timeline(); (["shop", "chef", "rest", "student", "point"] as const).forEach((id, i) => { const at = 0.15 + i * 0.17; if (id === "chef" || id === "rest") t.to(mood.drop, { [id]: 0, duration: 0.7, ease: "power3.out" }, at); else t.to(mood.drop, { [id]: 0, duration: 0.42, ease: "power2.in" }, at).to(mood.drop, { [id]: -0.045, duration: 0.08, ease: "sine.out" }).to(mood.drop, { [id]: 0, duration: 0.22, ease: "sine.inOut" }); });
    t.to(mood, { lift: 1, duration: 0.7, ease: "back.out(1.5)" }, 1.5); // not stopped when the footer leaves the screen: everybody must have arrived when it comes back
  }, [live, drawn, on, aim, mood, shoot]);
  useEffect(() => () => clearTimeout(quiet.current), []);
  useImperativeHandle(ref, () => ({ button: (v) => { mood.button = v; if (v) aim(); }, up: () => { mood.up = true; setTimeout(() => { mood.up = false; }, 1900); } }), [mood, aim]);
  const bye = useCallback(() => { clearTimeout(quiet.current); mood.wave = ""; setSay(""); }, [mood]), hello = (id: SlotId, long = false) => { clearTimeout(quiet.current); mood.wave = id; setSay(id); if (long) quiet.current = window.setTimeout(bye, 3000); };
  const list = SLOTS.filter((s) => !small || TRIO.includes(s.id)), slot = SLOTS.find((s) => s.id === say);
  const place = (s: (typeof SLOTS)[number]) => (small ? PLACES[s.id]! : s.area);
  return (
    <div ref={box} className="foot-art" data-drawn={drawn}>
      {seen && !live && env && (
        // eslint-disable-next-line @next/next/no-img-element -- ready-made pictures with exact sizes
        <img src={`/characters/foot/${small ? "trio" : "five"}-${who?.id ?? "startup"}.webp`} alt="" loading="lazy" decoding="async" className="foot-still" />
      )}
      {live && seen && !gate && <div aria-hidden className="absolute inset-0"><Guard onFail={() => setFailed(true)}><FootCanvas key={String(small)} cast={cast} mood={mood} still={shoot} run={on || !drawn} trio={small} onReady={() => setDrawn(true)} /></Guard></div>}
      {list.map((s) => { const [l, t, w, h] = place(s); return <button key={s.id} type="button" aria-label={`Say hello: ${s.line}`} className="foot-man" style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }} onPointerEnter={(e) => { if (e.pointerType === "mouse") hello(s.id); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") bye(); }} onClick={() => hello(s.id, true)} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) hello(s.id); }} onBlur={bye} />; })}
      {slot && <p key={slot.id} role="status" className="foot-says" style={{ left: `${Math.min(small ? 74 : 88, Math.max(small ? 26 : 12, place(slot)[0] + place(slot)[2] / 2))}%`, top: `${place(slot)[1]}%` }}>{slot.line}</p>}
      <span aria-hidden className="foot-ground" data-on={on} />
    </div>
  );
});
