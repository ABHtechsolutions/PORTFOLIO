"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { GuideConfig } from "@/data/guide";
import type { CharacterConfig } from "@/components/characters/config";
import { restOf } from "@/components/characters/motion";
import type { Look } from "@/components/characters/rig";
import { chooseAgain } from "@/lib/stage";
import { setGuideOn } from "@/lib/guide-state";
import GuideCanvas from "./GuideCanvas";
import { CAM_Y, Director, newCraft, type Panel, type Place } from "./director";

export default function GuideStage({ guide, config, still, low, path }: { guide: GuideConfig; config: CharacterConfig; still: boolean; low: boolean; path: string }) {
  const root = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null), dir = useRef<Director | null>(null), look = useRef<Look>({ x: 0, y: 0 });
  const pose = useMemo(() => restOf(config), [config]), place = useMemo<Place>(() => ({ x: -200, y: 0, u: 60, o: 0 }), []), craft = useMemo(() => newCraft(), []);
  const [phone] = useState(() => innerWidth < 768 || matchMedia("(pointer: coarse)").matches), [ready, setReady] = useState(false), [seen, setSeen] = useState(false);
  const [say, setSay] = useState<Panel>(null), [menu, setMenu] = useState(false), close = useRef(0);
  const cw = phone ? 160 : 400, ch = phone ? 130 : 330;

  useEffect(() => {
    const site = document.getElementById("site"); if (!ready || !site || !root.current) return;
    const d = new Director({ guide, config, pose, place, craft, look, still, phone, site, root: root.current, onPanel: setSay, onSeen: setSeen }); dir.current = d;
    return () => { d.destroy(); dir.current = null; };
  }, [ready, guide, config, pose, place, craft, still, phone]);
  useEffect(() => { if (ready && !document.querySelector("[data-no-guide]")) dir.current?.page(path); }, [ready, path]);

  // keep the speech panel in free space next to the guide; hide it when there is no room
  const open = !!say || menu;
  useLayoutEffect(() => {
    if (!open) return; const el = panel.current; if (!el) return;
    let raf = 0, last = 0; const fit = (t: number) => { if (t - last > 28) { last = t; el.style.visibility = dir.current?.visible && dir.current.fitPanel(el) ? "visible" : "hidden"; } raf = requestAnimationFrame(fit); };
    el.style.visibility = "hidden"; raf = requestAnimationFrame(fit); return () => cancelAnimationFrame(raf);
  }, [open, say, menu]);
  const keep = () => { clearTimeout(close.current); setMenu(true); }, drop = () => { clearTimeout(close.current); close.current = window.setTimeout(() => setMenu(false), 450); };

  const link = "min-h-6 text-left text-[13px] text-[var(--quiet)] underline underline-offset-[3px] hover:text-[#111111]";
  return (
    <div data-guide-root data-site style={{ background: "none" }}>
      <div ref={root} className="pointer-events-none fixed left-0 top-0 z-[45]" style={{ transform: "translate(var(--x),var(--y))", visibility: "hidden" }}>
        <div aria-hidden className="absolute" style={{ left: -cw / 2, top: `calc(${-ch / 2}px - ${CAM_Y - 0.01} * var(--u))` }}><GuideCanvas guide={guide} config={config} pose={pose} look={look} place={place} craft={craft} still={still} low={low} active={seen || !ready} w={cw} h={ch} onReady={() => setReady(true)} /></div>
        <button type="button" aria-label={`Your guide, the ${config.label.toLowerCase()}: show a tip`} onClick={() => { dir.current?.poke(); if (phone) { keep(); clearTimeout(close.current); close.current = window.setTimeout(() => setMenu(false), 5000); } }} onPointerEnter={(e) => e.pointerType === "mouse" && keep()} onPointerLeave={(e) => e.pointerType === "mouse" && drop()} onFocus={(e) => e.currentTarget.matches(":focus-visible") && keep()} onBlur={drop}
          className="pointer-events-auto absolute cursor-pointer rounded-2xl" style={{ width: "calc(1.4 * var(--u))", height: "calc(2.6 * var(--u))", left: "calc(-0.7 * var(--u))", top: "calc(-2.6 * var(--u))" }} />
      </div>
      {open && (
        <div ref={panel} onPointerEnter={keep} onPointerLeave={drop} onFocus={keep} onBlur={drop} className="fixed left-0 top-0 z-[46] w-max rounded-2xl bg-white px-3.5 py-2.5 text-[#111111] shadow-[0_6px_24px_rgba(60,40,20,.13)]">
          {say && <p role="status" key={say.id} className="text-[15px] font-medium leading-snug">{say.text}</p>}
          {(menu || say?.id === 1) && <div className={`flex flex-wrap gap-x-3 ${say ? "mt-1.5" : ""}`}><button type="button" className={`${link} [@media(pointer:coarse)]:min-h-11`} onClick={() => setGuideOn(false)}>Hide guide</button><button type="button" className={`${link} [@media(pointer:coarse)]:min-h-11`} onClick={chooseAgain}>Change character</button></div>}
        </div>
      )}
    </div>
  );
}
