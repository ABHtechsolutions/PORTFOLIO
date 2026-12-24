"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getCharacter } from "@/components/characters/config";
import { Guard } from "@/components/characters/Figure";
import { getGuide } from "@/data/guide";
import { useAudience, useGateOpen } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import { useGuideOn } from "@/lib/guide-state";

const GuideStage = dynamic(() => import("./GuideStage"), { ssr: false });
const PUBLIC = /^\/(?:$|(?:about|services|work|process|contact|for)(?:\/|$))/;

/** Decides whether a guide should exist at all. It loads after the page is ready, and the site never waits for it. */
export function Guide() {
  const path = usePathname(), who = useAudience(), gate = useGateOpen(), on = useGuideOn(), env = useGfx();
  const [calm, setCalm] = useState(false);
  // On the home page the hero already shows this person, so the second one is only loaded once somebody scrolls on.
  useEffect(() => { if (gate || !env) return; const go = () => setCalm(true), home = path === "/" || path.startsWith("/for/"), t = home ? 0 : setTimeout(go, env.tier < 2 ? 6000 : 900);
    if (home || env.tier < 2) window.addEventListener("scroll", go, { once: true, passive: true });
    return () => { clearTimeout(t); window.removeEventListener("scroll", go); setCalm(false); }; }, [gate, path, env]);
  const guide = getGuide(who?.id);
  // guides carry their tool in both hands, so either arm is free to point
  const config = useMemo(() => (guide ? { ...getCharacter(guide.id), rest: {} } : null), [guide]);
  if (!guide || !config || !calm || gate || !on || !env?.gl || !PUBLIC.test(path)) return null;
  return <Guard><GuideStage key={`${guide.id}${env.still}`} guide={guide} config={config} still={env.still} low={env.low} path={path} /></Guard>;
}
