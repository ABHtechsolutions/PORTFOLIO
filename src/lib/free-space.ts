/** Finds empty places on screen, so the guide never stands on text, buttons, pictures or form fields. */
export type Box = { l: number; t: number; r: number; b: number };
export type Spot = { x: number; y: number; u: number }; // feet position and size (pixels per scene unit)

export const hits = (a: Box, list: Box[], pad = 0) => list.some((b) => a.l - pad < b.r && a.r + pad > b.l && a.t - pad < b.b && a.b + pad > b.t);

const SOLID = "a[data-flip],button,input,textarea,select,summary,svg[role=img],canvas,iframe,img,[data-solid]";

/** Everything readable or clickable that is on (or just outside) the screen right now. */
export function readSolids(site: HTMLElement, around = 60): Box[] {
  const out: Box[] = [], vh = innerHeight, push = (r: DOMRect, p = 0) => { if (r.width > 3 && r.height > 3 && r.bottom > -around && r.top < vh + around && r.right > 0 && r.left < innerWidth) out.push({ l: r.left - p, t: r.top - p, r: r.right + p, b: r.bottom + p }); };
  site.querySelectorAll<HTMLElement>(SOLID).forEach((e) => { if (!e.closest(".cursor")) push(e.getBoundingClientRect()); });
  // pill buttons are links with padding: use the whole pill
  site.querySelectorAll<HTMLElement>("a[data-magnetic]").forEach((e) => push(e.getBoundingClientRect()));
  const w = document.createTreeWalker(site, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const p = n.parentElement; if (!p || !n.nodeValue?.trim()) continue;
    const r = p.getBoundingClientRect(); if (r.bottom < -around || r.top > vh + around || !r.width || p.closest("svg,select,.cursor,script,style")) continue;
    range.selectNodeContents(n); for (const x of range.getClientRects()) push(x);
  }
  out.push({ l: 0, t: -around, r: innerWidth, b: 72 }); // the header
  return out;
}

export type Want = { w: number; h: number; sizes: number[]; vw: number; vh: number; from?: Spot | null; targetY: number; pad?: number; columns?: number[] };

/** Best free standing place for a figure `w` x `h` scene units. Prefers the page edges, a large size and short walks. */
export function findSpot(solids: Box[], o: Want): Spot | null {
  let best: Spot | null = null, score = Infinity; const pad = o.pad ?? 10;
  for (const u of o.sizes) {
    const w = o.w * u, h = o.h * u, xs: number[] = [];
    if (o.columns) xs.push(...o.columns.map((c) => (c < 0.5 ? w / 2 + 6 : o.vw - w / 2 - 6)));
    else for (let x = w / 2 + 14; x <= o.vw - w / 2 - 14; x += 24) xs.push(x);
    if (!o.columns) xs.push(o.vw - w / 2 - 14);
    for (const x of xs) for (let y = o.vh - 10; y - h > 74; y -= o.columns ? o.vh : 26) {
      const edge = Math.min(x, o.vw - x) - w / 2, away = o.from ? Math.hypot(x - o.from.x, (y - o.from.y) * 0.6) : 0;
      const s = edge * 0.9 + away * 0.3 + Math.abs(y - o.targetY) * 0.45 - u * 7;
      if (s < score && !hits({ l: x - w / 2, t: y - h, r: x + w / 2, b: y + 4 }, solids, pad)) { score = s; best = { x, y, u }; }
    }
  }
  return best;
}
