"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useGfx } from "@/lib/gfx";
import type { Shot } from "./PersonCanvas";

const PersonCanvas = dynamic(() => import("./PersonCanvas"), { ssr: false });
const SHOTS: [Shot, string][] = [["front", "Front"], ["side", "Side"], ["face", "Face"], ["walk", "Walk"]];

/** Private review page for the new people. */
export function PersonReview() {
  const env = useGfx(), [shot, setShot] = useState<Shot>("front"), [ready, setReady] = useState(false);
  return (
    <div>
      <div data-stage data-ready={ready} className="relative h-[min(78svh,860px)] min-h-[460px] overflow-hidden rounded-3xl bg-[#F3E7D5]">
        {env?.gl ? <PersonCanvas shot={shot} still={env.still} onReady={() => setReady(true)} /> : env && <p className="grid h-full place-items-center px-6 text-center">This device cannot show 3D.</p>}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">{SHOTS.map(([id, label]) => <button key={id} type="button" aria-pressed={shot === id} onClick={() => setShot(id)} className={`min-h-11 rounded-full border px-5 text-[15px] font-medium ${shot === id ? "border-[#111111] bg-[#111111] text-white" : "border-[#CFC8BC] text-[#111111] hover:border-[#111111]"}`}>{label}</button>)}</div>
      <p className="mt-3 text-center text-[13px] text-[var(--quiet)]">Drag to turn. The eyes follow your pointer.</p>
    </div>
  );
}
