"use client";
import { useId } from "react";
import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import type { Box, Kind } from "./ink";

/** The small website is drawn on a sheet of this size. */
export const SHEET = { w: 480, h: 330, r: 18, bar: 36 };
type Part = [x: number, y: number, w: number, h: number];
/** What each kind of website is made of: its words, its button and its pictures. The visitor's other strokes become the pictures and the button. */
export const PLAN: Record<Kind, { name: string; says: string; words: [string, string]; size: number; at: [number, number]; middle?: boolean; button: Part; pictures: Part[] }> = {
  store: { name: "online store", says: "I knew it was a shop.", words: ["New in.", "Take a look."], size: 24, at: [28, 98], button: [28, 254, 112, 40], pictures: [[244, 58, 208, 142], [244, 212, 98, 82], [354, 212, 98, 82]] },
  business: { name: "business website", says: "I knew it was a business.", words: ["Good work.", "Well shown."], size: 26, at: [28, 104], button: [28, 254, 112, 40], pictures: [[248, 58, 204, 236]] },
  app: { name: "web application", says: "I knew it was an app.", words: ["All of it,", "in one place."], size: 23, at: [104, 82], button: [358, 62, 94, 36], pictures: [[104, 132, 236, 162], [352, 132, 100, 75], [352, 219, 100, 75]] },
  page: { name: "one-page site", says: "I knew it was one page.", words: ["One page.", "One idea."], size: 38, at: [240, 96], middle: true, button: [182, 158, 116, 40], pictures: [[28, 216, 424, 86]] },
};
export const partsOf = (k: Kind): Box[] => { const p = PLAN[k]; return [p.pictures[0], p.button, ...p.pictures.slice(1)].map(([x, y, w, h]) => ({ x, y, w, h })); };

const round = ([x, y, w, h]: Part, r: number) => { const q = Math.min(r, h / 2, w / 2); return `M${x + q} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`; };
/** A thin piece of the frame itself, from which a picture or the button is pulled out. */
const sliver = ([x, y, w, h]: Part) => { const right = x + w / 2 > SHEET.w * 0.4, X = right ? SHEET.w - 1 : 1, k = right ? -3 : 3; return `M${X} ${y}C${X + k * 2} ${y + h * 0.2} ${X + k * 0.3} ${y + h * 0.36} ${X + k * 1.4} ${y + h * 0.5}C${X + k * 2.4} ${y + h * 0.66} ${X + k * 0.3} ${y + h * 0.84} ${X} ${y + h}Z`; };
const TEE = "M-20-14L-8-22Q0-15 8-22L20-14 14-3 10-6V20H-10V-6L-14-3Z", BAG = "M-16-7H16L19 19H-19ZM-8-3V-11a8 8 0 0 1 16 0V-3", CUP = "M-16-13H10V8a9 9 0 0 1-9 9H-7a9 9 0 0 1-9-9ZM10-7h4a6 6 0 0 1 0 13h-4";

/** A finished page of one kind. Every piece grows out of the frame, so nothing is ever swapped. */
export function Site({ kind }: { kind: Kind }) {
  const p = PLAN[kind], id = useId().replace(/[^\w]/g, ""), [x, y] = p.at, line = p.size * 1.12, anchor = p.middle ? "middle" : "start", ink = { fill: "none", stroke: "var(--accent)", strokeWidth: 3.4, strokeLinecap: "round", strokeLinejoin: "round" } as const, pic = p.pictures[0], tint = "color-mix(in srgb, var(--accent) 22%, #FFFFFF)", half = p.words[1].length * p.size * 0.36, from = p.middle ? x - half : x, under = y + line + 9;
  return (
    <svg viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} className="site-svg">
      <defs>{p.words.map((_, i) => <clipPath key={i} id={`${id}w${i}`}><rect x="0" y={y + (i - 1) * line + 1} width={SHEET.w} height={line + 1} /></clipPath>)}{p.pictures.map((r, i) => <clipPath key={i} id={`${id}p${i}`}><path d={round(r, 12)} /></clipPath>)}</defs>
      <path data-draw="0" d={`M2 ${SHEET.bar}H${SHEET.w - 2}`} {...ink} strokeWidth={2.4} />{[0, 1, 2].map((i) => <circle key={i} data-pop="0" cx={20 + i * 13} cy={SHEET.bar / 2 + 1} r="4" fill="var(--accent)" />)}
      {kind === "app" && <><path data-draw="1" d={`M82 ${SHEET.bar}V${SHEET.h - 2}`} {...ink} strokeWidth={2.4} />{[0, 1, 2, 3].map((i) => <path key={i} data-draw="2" d={`M24 ${66 + i * 26}H${i % 2 ? 50 : 58}`} stroke={i ? "#CFCBC2" : "var(--accent)"} strokeWidth="8" strokeLinecap="round" />)}</>}
      {p.pictures.map((r, i) => <path key={i} data-grow={i} data-from={sliver(r)} d={round(r, 12)} style={{ fill: i % 2 ? "color-mix(in srgb, var(--accent) 40%, #FFFFFF)" : tint }} />)}
      {/* what is on the pictures */}
      {kind === "store" && p.pictures.map((r, i) => <g key={i} transform={`translate(${r[0] + r[2] / 2} ${r[1] + r[3] / 2}) scale(${i ? 1.25 : 2.3})`}><path data-draw="3" d={[TEE, BAG, CUP][i]} fill="none" stroke="#111111" strokeWidth={i ? 2.4 : 1.6} strokeLinejoin="round" strokeLinecap="round" /></g>)}
      {(kind === "business" || kind === "page") && <g clipPath={`url(#${id}p0)`}><circle data-rise={pic[3] * 0.9} cx={pic[0] + pic[2] * 0.68} cy={pic[1] + pic[3] * 0.36} r={pic[3] * (kind === "page" ? 0.22 : 0.13)} fill="#111111" /><path data-rise={pic[3] * 0.8} d={`M${pic[0] - 9} ${pic[1] + pic[3] + 40}V${pic[1] + pic[3] * 0.72}Q${pic[0] + pic[2] * 0.3} ${pic[1] + pic[3] * 0.28} ${pic[0] + pic[2] * 0.62} ${pic[1] + pic[3] * 0.72}T${pic[0] + pic[2] + 9} ${pic[1] + pic[3] * 0.62}V${pic[1] + pic[3] + 40}Z`} fill="var(--accent)" /></g>}
      {kind === "app" && <><path data-draw="3" d="M124 262L158 218 186 240 226 176 262 214 318 160" fill="none" stroke="var(--accent)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />{[0, 1, 2, 3].map((i) => <path key={i} data-draw="3" d={`M${371 + i * 20} 194V${[176, 164, 170, 148][i]}`} stroke="#111111" strokeWidth="9" strokeLinecap="round" />)}<circle data-draw="3" cx="402" cy="256.500" r="21" fill="none" stroke="#111111" strokeWidth="9" pathLength="1" /></>}
      {/* the headline rises out of a line that is written under it */}
      <path data-pen d={`M${from} ${under}q8-8 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0`} {...ink} strokeWidth={4} />
      <g style={{ fontFamily: "var(--font-wide)", fontStretch: "112%", fontWeight: 900, letterSpacing: "-.045em" }}>{p.words.map((w, i) => <g key={w} clipPath={`url(#${id}w${i})`}><text data-word x={x} y={y + i * line - p.size * 0.16} textAnchor={anchor} fontSize={p.size} fill="#111111">{w.toUpperCase()}</text></g>)}</g>
      {!p.middle && kind !== "app" && [0, 1, 2].map((i) => <path key={i} data-draw="2" d={`M${x + 4} ${under + 22 + i * 17}H${x + [176, 158, 96][i]}`} stroke="#CFCBC2" strokeWidth="7" strokeLinecap="round" />)}
      <path data-grow="1" data-from={sliver(p.button)} d={round(p.button, 20)} fill="var(--accent)" /><path data-draw="4" d={`M${p.button[0] + p.button[2] / 2 - 17} ${p.button[1] + p.button[3] / 2}h34m-9-8l9 8-9 8`} fill="none" stroke="var(--on-accent)" strokeWidth="3.600" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

let known = false;
/** The website growing out of its frame, from 0 to 1. The hero moves this timeline itself, forwards and back. */
export function growSite(el: Element): gsap.core.Timeline {
  if (!known) { gsap.registerPlugin(DrawSVGPlugin, MorphSVGPlugin); known = true; } const all = (s: string) => el.querySelectorAll<SVGElement>(s), tl = gsap.timeline({ paused: true });
  const draw = (n: number, at: number, duration: number, stagger = 0.05) => { const t = all(`[data-draw="${n}"]`); if (t.length) tl.fromTo(t, { drawSVG: "0% 0%", opacity: 0 }, { drawSVG: "0% 100%", duration, stagger, ease: "power2.inOut" }, at).to(t, { opacity: 1, duration: 0.01, stagger }, at + 0.02); };
  draw(0, 0, 0.42); draw(1, 0.1, 0.4); tl.fromTo(all("[data-pop]"), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.28, ease: "back.out(2.4)", stagger: 0.05 }, 0.12);
  all("[data-grow]").forEach((e, i) => { const to = e.getAttribute("d")!; tl.fromTo(e, { morphSVG: e.dataset.from! }, { morphSVG: to, duration: 0.55, ease: "back.out(1.15)" }, 0.08 + i * 0.09); });
  const pen = all("[data-pen]"); tl.fromTo(pen, { drawSVG: "0% 0%", opacity: 0 }, { drawSVG: "0% 100%", duration: 0.3, ease: "power2.inOut" }, 0.18).to(pen, { opacity: 1, duration: 0.01 }, 0.2).to(pen, { drawSVG: "100% 100%", duration: 0.32, ease: "power2.in" }, 0.56).to(pen, { opacity: 0, duration: 0.01 }, 0.88);
  tl.fromTo(all("[data-word]"), { yPercent: 120 }, { yPercent: 0, duration: 0.42, ease: "power3.out", stagger: 0.09 }, 0.3); draw(2, 0.42, 0.3); draw(3, 0.5, 0.45, 0.07); const up = all("[data-rise]"); if (up.length) tl.fromTo(up, { y: (_, e: SVGElement) => Number(e.dataset.rise) }, { y: 0, duration: 0.5, ease: "back.out(1.3)", stagger: 0.08 }, 0.42); draw(4, 0.72, 0.28);
  return tl;
}
