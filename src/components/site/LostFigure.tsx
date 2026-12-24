"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { getCharacter } from "@/components/characters/config";
import { Guard, useLook, useOnScreen } from "@/components/characters/Figure";
import { useAudience } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";

const CharacterCanvas = dynamic(() => import("@/components/characters/CharacterCanvas"), { ssr: false });

/** The visitor's own character waves on the 404 page. */
export function LostFigure() {
  const ref = useRef<HTMLDivElement>(null), look = useLook(ref), { on } = useOnScreen(ref), env = useGfx(), who = useAudience();
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [wave, setWave] = useState(false);
  const c = getCharacter(who?.id ?? "college");
  useEffect(() => { if (!ready) return; const a = setTimeout(() => setWave(true), 500), b = setTimeout(() => setWave(false), 3400); return () => { clearTimeout(a); clearTimeout(b); }; }, [ready]);
  return (
    <div ref={ref} onPointerEnter={() => setWave(true)} onPointerLeave={() => setWave(false)} className="relative mx-auto h-[min(44svh,420px)] w-full max-w-[460px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {(!ready || failed) && env && <img src={c.still} alt="" className="absolute inset-0 h-full w-full object-contain" />}
      {env?.gl && !failed && <Guard onFail={() => setFailed(true)}><CharacterCanvas key={c.id} config={c} hover={wave} still={env.still} low={env.low} active={on} look={look} onReady={() => setReady(true)} /></Guard>}
    </div>
  );
}
