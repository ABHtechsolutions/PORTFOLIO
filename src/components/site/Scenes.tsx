"use client";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { getCharacter } from "@/components/characters/config";
import { Guard, useLook, useOnScreen } from "@/components/characters/Figure";
import { ConceptPreview } from "./ConceptPreview";
import { useAudience } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import { getProject } from "@/data/projects";

const DevicesCanvas = dynamic(() => import("@/components/characters/SceneCanvases").then((m) => m.DevicesCanvas), { ssr: false });

/** What to draw, and whether this device should draw it at all. */
function useScene(ref: React.RefObject<HTMLElement | null>) {
  const who = useAudience(), env = useGfx(), { on, seen } = useOnScreen(ref, "300px"), look = useLook(ref);
  const [failed, setFailed] = useState(false), [ready, setReady] = useState(false);
  const c = who ? getCharacter(who.id) : null;
  return { c, env, look, on, seen, ready, show: !!env?.gl && !failed && seen, fail: () => setFailed(true), onReady: () => setReady(true), kind: c?.screen ?? ("store" as const), accent: c?.accent ?? "#2F55E8", preview: getProject(who?.concept ?? "clothing-brand")!.preview, still: !!env?.still, low: !!env?.low };
}

/** Browser, tablet and phone beside "We design it, then we build it". */
export function Devices() {
  const stage = useRef<HTMLDivElement>(null), s = useScene(stage);
  return (
    <div ref={stage} aria-hidden className="relative h-[clamp(340px,42vw,520px)]">
      {s.env && !s.env.gl && <div className="absolute inset-0 grid place-items-center"><ConceptPreview kind={s.preview} className="rounded-2xl" /></div>}
      {s.show && <Guard onFail={s.fail}><DevicesCanvas kind={s.kind} accent={s.accent} still={s.still} low={s.low} active={s.on} look={s.look} onReady={s.onReady} /></Guard>}
    </div>
  );
}
