/** A torn paper edge: the sheet above lies over the next section. The lines are worked out once from fixed numbers, so server and browser agree. */
const W = 1440, H = 96;
function rip(seed: number) {
  const wave = (x: number, len: number, k: number) => { const i = Math.floor(x / len), t = x / len - i, e = t * t * (3 - 2 * t), r = (n: number) => { const s = Math.sin((n + 1) * 127.1 + k * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); }; return r(i) + (r(i + 1) - r(i)) * e; };
  let edge = "", rim = "";
  for (let x = 0; x <= W; x += 6) { const y = 8 + wave(x, 210, 1) * 30 + wave(x, 74, 2) * 18 + wave(x, 21, 3) * 6 + wave(x, 7, 4) * 2.4, z = y + 3.5 + wave(x, 33, 5) * 9 + wave(x, 6.5, 6) * 3.4; edge += `L${x} ${y.toFixed(1)}`; rim += `L${x} ${z.toFixed(1)}`; }
  return { edge: `M0-90${edge}L${W}-90Z`, rim: `M0-90${rim}L${W}-90Z`, below: `M0 ${H + 40}${edge}L${W} ${H + 40}Z`, inner: `M0 ${H + 40}${rim}L${W} ${H + 40}Z`, line: `M0 40${edge}`.replace("M0 40L", "M") };
}
const RIPS = [rip(1), rip(2), rip(3)];

/** `paper` is the colour of the section above. The edge tears open while the page scrolls (see SiteMotion). */
/** With `next`, the colour of the section below, the edge is cut out of the section above instead, so whatever reaches its bottom is torn along with it. */
export function Tear({ paper, kind = 0, next }: { paper: string; kind?: 0 | 1 | 2; next?: string }) {
  const { edge, rim, below, inner, line } = RIPS[kind];
  if (next) return <div aria-hidden className="tear tear-up"><div><svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"><path d={below} fill="#FFFEFA" /><path d={inner} style={{ fill: next }} /><path d={line} fill="none" stroke="#1A1408" strokeOpacity=".16" strokeWidth="1.2" /></svg></div></div>;
  return <div aria-hidden className="tear"><div><svg data-tear viewBox={`0 -90 ${W} ${H + 90}`} preserveAspectRatio="none"><path d={rim} fill="#FFFEFA" /><path d={rim} fill="none" stroke="#1A1408" strokeOpacity=".12" strokeWidth="1" /><path d={edge} style={{ fill: paper }} /><path d={edge} fill="none" stroke="#1A1408" strokeOpacity=".16" strokeWidth="1.2" /></svg></div></div>;
}
