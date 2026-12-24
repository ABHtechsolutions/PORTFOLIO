"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Guard, useOnScreen } from "@/components/characters/Figure";
import { useGfx } from "@/lib/gfx";
import type { State } from "./DeviceCanvas";
import { HIGH, KEYS, seenY, WIDE, type Box, type Mode } from "./keys";

const DeviceCanvas = dynamic(() => import("./DeviceCanvas"), { ssr: false });

/** "Why a concept beats a template": a handheld device with nine keys. Without 3D or motion, the nine comparisons as a plain list. */
export function Handheld() {
  const box = useRef<HTMLDivElement>(null), env = useGfx(), { on } = useOnScreen(box, "60px"), { seen } = useOnScreen(box, "700px"), [failed, setFailed] = useState(false), [ready, setReady] = useState(false), [high, setHigh] = useState(false), [key, setKey] = useState(-1), [mode, setMode] = useState<Mode>("template"), live = !!env?.gl && !env.still && !failed, plan = high ? HIGH : WIDE;
  const state = useRef<State>({ key: -1, hover: -1, down: -1, mode: "template", turn: 0, typed: 0, tilt: { x: 0, y: 0 }, still: false }), touched = useRef(false);
  useEffect(() => { const mq = matchMedia("(max-width: 767px)"), f = () => setHigh(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);
  const press = useCallback((i: number) => { touched.current = true; const s = state.current; s.key = i; s.turn = i; s.typed = performance.now() / 1000; setKey(i); }, []);
  const change = useCallback((m: Mode) => { const s = state.current; if (s.mode !== m) { s.mode = m; s.typed = performance.now() / 1000; } setMode(m); }, []);
  // it arrives grey, like every template, and then the colours come in once by themselves
  useEffect(() => { if (!live || !ready || !on) return; state.current.typed = performance.now() / 1000; const t = setTimeout(() => { if (!touched.current) change("concept"); }, 1700); return () => clearTimeout(t); }, [live, ready, on, change]);
  const at = (b: Box): React.CSSProperties => ({ left: `${50 + ((b.x - b.w / 2) / plan.view.w) * 100}%`, top: `${50 - (seenY(b.y + b.h / 2) / plan.view.h) * 100}%`, width: `${(b.w / plan.view.w) * 100}%`, height: `${(b.h / plan.view.h) * 100}%` });
  const lean = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); state.current.tilt = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 }; };
  const k = KEYS[key];
  return (
    <section id="why" data-guide-off className="device" aria-labelledby="device-title">
      <h2 id="device-title" className="big">Why a concept beats a template.</h2><p className="device-lead">{env && !live ? "Nine reasons, side by side." : "Switch between the two, then press a key."}</p>
      <div ref={box} className="device-box" data-live={live} style={live ? { aspectRatio: `${plan.view.w} / ${plan.view.h}` } : undefined} onPointerMove={lean} onPointerLeave={() => { state.current.tilt = { x: 0, y: 0 }; state.current.hover = -1; }}>
        {live && seen && <div aria-hidden className="absolute inset-0 transition-opacity duration-500" style={{ opacity: ready ? 1 : 0 }}><Guard onFail={() => setFailed(true)}><DeviceCanvas key={String(high)} plan={plan} state={state} run={on || !ready} onReady={() => setReady(true)} /></Guard></div>}
        {live && <>
          {(["template", "concept"] as const).map((m, i) => <button key={m} type="button" aria-pressed={mode === m} aria-label={m === "template" ? "Template" : "Concept"} className="device-key" style={at(plan.modes[i])} onClick={() => { touched.current = true; change(m); }} />)}
          <button type="button" aria-label="ABH dial: next comparison" className="device-key !rounded-full" style={at(plan.dial)} onClick={() => press((key + 1) % KEYS.length)} />
          {KEYS.map((x, i) => <button key={x.id} type="button" aria-pressed={key === i} aria-label={x.label} className="device-key" style={at(plan.keys[i])} onClick={() => press(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") state.current.hover = i; }} onPointerLeave={() => { state.current.hover = state.current.down = -1; }} onPointerDown={() => { state.current.down = i; }} onPointerUp={() => { state.current.down = -1; }} onPointerCancel={() => { state.current.down = -1; }} />)}
          <p role="status" className="sr-only">{k ? `${k.label}. Template: ${k.template} Concept: ${k.concept}` : ""}</p>
        </>}
      </div>
      <dl className={live ? "sr-only" : "device-list"}>{KEYS.map((x) => <div key={x.id}><dt>{x.label}</dt><dd><b>Template</b>{x.template}</dd><dd><b>Concept</b>{x.concept}</dd></div>)}</dl>
    </section>
  );
}
