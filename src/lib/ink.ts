/** Which colour stays readable at a point of the page: looks through the layers there until one of them has a colour of its own. */
const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const luminance = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
/** Black and white have the same contrast on this brightness; above it black is easier to read. */
export const MIDDLE = 0.179;

const N = 16, pictures = new WeakMap<HTMLImageElement, Uint8ClampedArray | null>();
/** A tiny copy of a picture, to know how bright it is at one spot. */
function small(img: HTMLImageElement) {
  const had = pictures.get(img); if (had !== undefined) return had; if (!img.complete || !img.naturalWidth) return null; // not loaded yet: asked again next time
  let px: Uint8ClampedArray | null = null;
  try { const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d", { willReadFrequently: true }); if (g) { g.drawImage(img, 0, 0, N, N); px = g.getImageData(0, 0, N, N).data; } } catch { px = null; /* a picture from another site may not be read: the layer below decides */ }
  pictures.set(img, px); return px;
}
function brightness(x: number, y: number, skip: (e: Element) => boolean): number {
  for (const e of document.elementsFromPoint(x, y)) {
    if (skip(e)) continue;
    if (e instanceof HTMLImageElement) { const px = small(e); if (px) { const r = e.getBoundingClientRect(), at = (v: number) => Math.min(N - 1, Math.max(0, Math.floor(v * N))), i = (at((y - r.top) / r.height) * N + at((x - r.left) / r.width)) * 4; if (px[i + 3] > 140) return luminance(px[i], px[i + 1], px[i + 2]); } }
    const m = getComputedStyle(e).backgroundColor.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/); if (m && (m[4] === undefined || Number(m[4]) > 0.6)) return luminance(+m[1], +m[2], +m[3]);
  }
  return 1;
}
/** How bright the page is behind this box, 0 to 1. */
export function behind(r: DOMRect, skip: (e: Element) => boolean) { const y = Math.max(2, r.top + r.height / 2), of = [0.12, 0.5, 0.88].map((k) => brightness(r.left + r.width * k, y, skip)); return of.reduce((s, v) => s + v, 0) / of.length; }
/** "dark" or "light" lettering on something this bright. */
export const inkOn = (b: number): "dark" | "light" => (b > MIDDLE ? "dark" : "light");
/** The contrast between two brightnesses, 1 to 21. */
export const apart = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
