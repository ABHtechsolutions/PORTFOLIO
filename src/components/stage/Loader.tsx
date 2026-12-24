import type { Ref } from "react";

const CAPS = ["Every website starts with a dot.", "Then a line.", "Then someone like you."];
/** The empty sheet for the opening story. The server sends it with the page: the dot falls and the first caption is readable before any script arrives. */
export function Loader({ box }: { box: Ref<HTMLDivElement> }) {
  return (
    <div ref={box} aria-hidden className="absolute inset-0">
      <svg width="100%" height="100%" className="absolute inset-0" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <defs>{CAPS.concat("").map((_, i) => <clipPath key={i} id={`story-${i}`}><rect data-clip /></clipPath>)}</defs>
        {CAPS.concat("").map((_, i) => <g key={i} clipPath={`url(#story-${i})`}><path data-fill stroke="none" style={{ visibility: "hidden" }} /></g>)}
        <path data-lead /><path data-ring style={{ opacity: 0 }} /><g data-ground><path data-line vectorEffect="non-scaling-stroke" /></g><path data-floor vectorEffect="non-scaling-stroke" style={{ opacity: 0 }} />
      </svg>
      <div data-dot className="story-dot" /><span data-num className="story-num">0</span>
      <div className="story-caps">{CAPS.map((c) => <p key={c} data-cap>{c}</p>)}</div>
    </div>
  );
}
