"use client";
import { useEffect, useRef } from "react";
import { getCharacter } from "@/components/characters/config";
import { AUDIENCES } from "@/data/audiences";
import { INTROS } from "@/data/chat";

/** Everyone at once: a face, a name and one line each. Opened with "See all", or (`full`) the whole screen when there is no 3D or no motion. */
export function PeopleList({ full = false, onPick }: { full?: boolean; onPick: (i: number) => void }) {
  const box = useRef<HTMLUListElement>(null); useEffect(() => { if (!full) box.current?.querySelector("button")?.focus({ preventScroll: true }); }, [full]);
  const list = (
    <ul ref={box} aria-label="Characters" className="mx-auto grid max-w-[1240px] gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{AUDIENCES.map((a, i) => (
      <li key={a.id}><button type="button" onClick={() => onPick(i)} style={{ "--c": a.accent } as React.CSSProperties} className="group flex h-full w-full cursor-pointer items-center gap-4 rounded-2xl bg-white p-3 text-left outline-offset-2 transition-shadow hover:shadow-[0_0_0_2px_var(--c)] focus-visible:shadow-[0_0_0_2px_var(--c)]">
        <span className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-full bg-[#F1ECE1] transition-colors duration-300 group-hover:bg-[var(--c)] group-focus-visible:bg-[var(--c)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- small pre-rendered pictures of our own characters */}
          <img src={getCharacter(a.id).still} alt="" width={410} height={640} decoding="async" className="absolute left-1/2 top-[3px] w-[142px] max-w-none -translate-x-1/2" />
        </span>
        <span><span className="block text-[17px] font-extrabold leading-tight tracking-[-0.02em]">{a.label}</span><span className="mt-1 block text-[14.5px] leading-snug text-[#55534E]">{INTROS[a.id]}</span></span>
      </button></li>))}</ul>
  );
  if (!full) return list;
  return <div className="px-4 pb-16 pt-16 sm:px-8"><h2 id="stage-title" className="text-center text-[clamp(2.6rem,9vw,7rem)] font-black uppercase leading-[0.9] tracking-[-0.055em]">Who are you?</h2><p className="mb-8 mt-4 text-center text-[17px] text-[#55534E]">Pick the one most like you. Your website changes colour to match.</p>{list}</div>;
}
