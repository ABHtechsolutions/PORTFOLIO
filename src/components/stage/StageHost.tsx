"use client";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getCharacter } from "@/components/characters/config";
import { AUDIENCES, type AudienceId } from "@/data/audiences";
import { chooseAudience, restoreAudience, setGate, useGateKind } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import { Loader } from "./Loader";
import { PeopleList } from "./PeopleList";

const Stage = dynamic(() => import("./Stage").then((m) => m.Stage), { ssr: false });
/** How long loading may stand still before the simple list opens instead. A slow computer that is still getting on with it is left alone. */
const PATIENCE = 8000;

/** Opens "Who are you?" over the home page: first the drawn story, then the people on their plain ground. */
export function StageHost() {
  const covered = useGateKind() !== "", env = useGfx(), path = usePathname(), router = useRouter(), away = path !== "/", sheet = useRef<HTMLDivElement>(null), out = useRef<(() => void) | null>(null);
  const [used, setUsed] = useState(false), [told, setTold] = useState(false), [broken, setBroken] = useState(false), [pics, setPics] = useState(false), [fading, setFading] = useState(false), [again, setAgain] = useState(false), [step, setStep] = useState(0), [round, setRound] = useState(0);
  if (covered && !used) setUsed(true);
  if (!covered && used && !again) setAgain(true); // from now on the ground fades in when it opens
  const flat = broken || (!!env && (!env.gl || env.still)), list = flat && used && (pics || !env?.still);
  useEffect(() => { restoreAudience(); }, []);
  useEffect(() => {
    (window as unknown as { __abhGate: boolean }).__abhGate = true; // tells the boot script that this screen has taken over
    const site = document.getElementById("site"); if (site) site.inert = covered;
  }, [covered]);
  // too slow, or the graphics card gave up: the simple list of characters
  const fail = useCallback(() => setBroken(true), []), story = useCallback(() => setTold(true), []);
  useEffect(() => { if (!covered || told || flat) return; const t = setTimeout(fail, Math.max(0, PATIENCE - (!step && document.documentElement.dataset.gate && performance.now() < PATIENCE ? performance.now() : 0))); return () => clearTimeout(t); }, [covered, told, flat, fail, step]);
  // no motion: the finished drawing stands still and counts the pictures that have arrived
  useEffect(() => {
    if (!covered || !env?.still || pics) return; let on = true, n = 0; void import("./story").then(({ partsOf, stillDrawing }) => { const e = sheet.current; if (!on || !e) return; const parts = partsOf(e), t0 = performance.now(); stillDrawing(parts); const done = () => { if (on) setPics(true); }, one = () => { n++; parts.num.textContent = `${Math.round((n / AUDIENCES.length) * 100)}%`; if (n === AUDIENCES.length) setTimeout(done, Math.max(0, 900 - (performance.now() - t0))); }; for (const a of AUDIENCES) { const i = new Image(); i.onload = i.onerror = one; i.src = getCharacter(a.id).still; } setTimeout(done, PATIENCE); }); return () => { on = false; };
  }, [covered, env, pics]);
  /** The opening screen leaves memory completely once somebody has been chosen. "Change character" loads it again, with the short story. */
  const gone = useCallback(() => { document.documentElement.dataset.again = ""; out.current = null; setUsed(false); setTold(false); setStep(0); setRound((n) => n + 1); }, []);
  /** Opens the website with a plain fade: for Skip, and for the list. */
  const leave = useCallback((id: AudienceId | null) => { if (id && away) router.push("/"); chooseAudience(id); setGate(false); window.scrollTo(0, 0); }, [away, router]);
  const pick = (i: number) => { setFading(true); setTimeout(() => leave(AUDIENCES[i].id), 20); setTimeout(() => { setFading(false); }, 420); };
  // skipped before anything was ready: the half-made ground goes away, and is made in peace if the visitor asks for it
  const skip = () => { if (out.current && told && !flat) out.current(); else { setTold(true); setAgain(true); setUsed(false); leave(null); } };
  const bye = useCallback((f: (() => void) | null) => { out.current = f; }, []);
  return (
    <>
      <div className="stage-cover" data-done={told || list} data-again={again}><Loader key={round} box={sheet} /></div>
      {list && (covered || fading) && <div role="dialog" aria-modal="true" aria-labelledby="stage-title" className={`stage fixed inset-0 z-[80] overflow-y-auto bg-[var(--ground)] text-[#111111] transition-opacity duration-300 ${fading ? "pointer-events-none opacity-0" : "animate-[soft-in_.35s_ease_both]"}`}><PeopleList full onPick={pick} /></div>}
      {used && env && !flat && <Stage sheet={sheet} told={told} onTold={story} onStep={setStep} onFail={fail} onSkip={bye} onGone={gone} />}
      <button type="button" onClick={skip} className="stage-skip min-h-11 rounded-full px-4 text-[15px] font-medium text-[#111111] hover:bg-[#EFE9DD]">Skip</button>
    </>
  );
}
