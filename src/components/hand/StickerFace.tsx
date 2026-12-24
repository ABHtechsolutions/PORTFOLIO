import { useId } from "react";
import type { Sticker } from "./plan";

const FILL = { tint: "var(--tint)", ink: "#111111", paper: "#FFFFFF" }, INK = { tint: "#111111", ink: "#FFFFFF", paper: "#111111" };
/** One die-cut sticker. The corner at the bottom right can fold up: `peel()` below moves the fold. */
export function StickerFace({ s }: { s: Sticker }) {
  const id = useId(), [w, h] = s.box, base = <path d={s.path} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="19" strokeLinejoin="round" />;
  const word = { fill: INK[s.look], fontSize: s.size, className: "st-word" };
  return (
    <svg aria-hidden viewBox={`0 0 ${w} ${h}`} data-peel={w + h} className="st-svg">
      <defs><clipPath id={`${id}a`}><polygon data-front points={`-40,-40 ${w + 40},-40 ${w + 40},${h + 40} -40,${h + 40}`} /></clipPath><clipPath id={`${id}b`}><polygon data-corner points="0,0 0,0 0,0" /></clipPath></defs>
      <g clipPath={`url(#${id}a)`}>
        <path d={s.path} transform="translate(1.5 5)" fill="#111111" stroke="#111111" strokeWidth="19" strokeLinejoin="round" opacity=".2" />{base}
        <path d={s.path} fill={FILL[s.look]} />{s.look === "paper" && <path d={s.path} transform={`translate(${w * 0.04} ${h * 0.04}) scale(.92)`} fill="none" stroke="#111111" strokeWidth="4" />}
        {s.arc ? <><path id={`${id}c`} d={s.arc} fill="none" /><text {...word} textAnchor="middle"><textPath href={`#${id}c`} startOffset="50%">{s.word}</textPath></text></> : <text {...word} textAnchor="middle" x={s.text![0]} y={s.text![1]}>{s.word}</text>}
      </g>
      <g data-fold style={{ display: "none" }}><g clipPath={`url(#${id}b)`}><path d={s.path} fill="#E4E1DA" stroke="#E4E1DA" strokeWidth="19" strokeLinejoin="round" /></g></g>
    </svg>
  );
}
/** The plain back, seen for a moment while the sticker turns over. */
export const StickerBack = ({ s }: { s: Sticker }) => <svg aria-hidden viewBox={`0 0 ${s.box[0]} ${s.box[1]}`} className="st-svg st-back"><path d={s.path} fill="#E4E1DA" stroke="#FFFFFF" strokeWidth="19" strokeLinejoin="round" /></svg>;

/** Folds the corner along a slanted line: what lies beyond the line is cut away and drawn again, mirrored, as the pale back of the sticker. `k` 0 flat, 1 half gone. */
export function peel(svg: SVGSVGElement, k: number) {
  const { width: w, height: h } = svg.viewBox.baseVal, c = w + h + 14 - k * h * 1.15, far = w + h + 80, fold = svg.querySelector<SVGGElement>("[data-fold]")!;
  fold.style.display = k > 0.01 ? "" : "none"; svg.querySelector("[data-front]")!.setAttribute("points", k > 0.01 ? `-40,-40 ${c + 40},-40 -40,${c + 40}` : `-40,-40 ${w + 40},-40 ${w + 40},${h + 40} -40,${h + 40}`); if (k <= 0.01) return;
  svg.querySelector("[data-corner]")!.setAttribute("points", `${c + 40},-40 ${far},-40 ${far},${far} -40,${far} -40,${c + 40}`); fold.setAttribute("transform", `matrix(0 -1 -1 0 ${c} ${c})`);
}
