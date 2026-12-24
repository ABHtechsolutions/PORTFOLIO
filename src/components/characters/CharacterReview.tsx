"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { useGfx } from "@/lib/gfx";
import { CHARACTERS, CLOSING_LINE } from "./config";
import { Guard, useLook, useOnScreen } from "./Figure";
import type { View } from "./CharacterCanvas";

const CharacterCanvas = dynamic(() => import("./CharacterCanvas"), { ssr: false });
const VIEWS: { id: View; label: string }[] = [{ id: "front", label: "Front" }, { id: "side", label: "Side" }, { id: "face", label: "Face" }];
const pill = (on: boolean) => `rounded-full border px-5 py-2.5 text-[15px] font-medium ${on ? "border-[#111111] bg-[#111111] text-white" : "border-[#CFC8BC] text-[#111111] hover:border-[#111111]"}`;

export function CharacterReview() {
  const stage = useRef<HTMLDivElement>(null), look = useLook(stage), { on } = useOnScreen(stage);
  const env = useGfx();
  const [who, setWho] = useState(0), [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>("front"), [hover, setHover] = useState(false), [run, setRun] = useState(0), [step, setStep] = useState(-1);
  const config = CHARACTERS[who];
  const play = () => { setHover(false); setView("story"); setStep(-1); setRun((n) => n + 1); };
  const show = (v: View) => { setView(v); setRun(0); setStep(-1); };
  const current = step >= 0 && step < 4 ? config.story[step] : null, use3d = env?.gl && !failed;

  return (
    <div>
      <div className="mb-5 flex flex-wrap justify-center gap-2.5">{CHARACTERS.map((c, i) => <button key={c.id} type="button" aria-pressed={i === who} className={pill(i === who)} onClick={() => { setWho(i); show("front"); }}>{c.label}</button>)}</div>
      <div ref={stage} data-stage data-ready={ready} className="relative h-[min(74svh,720px)] min-h-[440px] overflow-hidden rounded-3xl bg-[#EFEBE2]">
        {(!use3d || !ready) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={config.still} alt={`${config.label}, a 3D toy-style character`} className="absolute inset-0 h-full w-full object-contain" />
        )}
        {use3d && <Guard onFail={() => setFailed(true)}><CharacterCanvas key={config.id} config={config} view={view} hover={hover} run={run} still={env.still} low={env.low} active={on} look={look} onStep={setStep} onReady={() => setReady(true)} /></Guard>}
        <button type="button" onClick={play} onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)} onPointerLeave={() => setHover(false)} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHover(true)} onBlur={() => setHover(false)}
          aria-label={`${config.label}: play the story`} className="absolute inset-0 cursor-pointer rounded-3xl focus-visible:outline-4 focus-visible:-outline-offset-4" style={{ outlineColor: config.accent }} />
        <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-0 px-6 pb-6 text-center text-[#111111]">
          {current && <p key={current.key} className="fade-in" style={{ "--d": "0s" } as React.CSSProperties}><b className="font-medium">{step + 1}. {current.title}.</b> {current.caption}</p>}
          {step === 4 && <p className="fade-in text-xl font-medium tracking-[-0.02em]" style={{ "--d": "0s" } as React.CSSProperties}>{CLOSING_LINE}</p>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {VIEWS.map((v) => <button key={v.id} type="button" aria-pressed={view === v.id} onClick={() => show(v.id)} className={pill(view === v.id)}>{v.label}</button>)}
        <button type="button" onClick={play} className={pill(view === "story")}>Play the story</button>
      </div>
    </div>
  );
}
