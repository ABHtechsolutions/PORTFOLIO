"use client";
import { getGuide } from "@/data/guide";
import { useAudience } from "@/lib/audience";
import { useGfx } from "@/lib/gfx";
import { setGuideOn, useGuideOn } from "@/lib/guide-state";

/** In the footer, so a hidden guide can always be brought back. */
export function GuideToggle() {
  const who = useAudience(), on = useGuideOn(), env = useGfx();
  if (!getGuide(who?.id) || !env?.gl) return null;
  return <button type="button" onClick={() => setGuideOn(!on)} className="tap float-right min-h-6 underline underline-offset-4 hover:text-[var(--accent-text)]">{on ? "Hide guide" : "Show guide"}</button>;
}
