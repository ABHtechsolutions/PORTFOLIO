import { AUDIENCES } from "@/data/audiences";
import { crownOf, cutOf, HEIGHTS } from "@/components/people/heights";

/** Turns each visitor type's accent into readable colours, so a new accent can never produce unreadable text. */
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const luminanceOf = (h: string) => rgb(h).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a: string, b: string) => { const [x, y] = [luminanceOf(a), luminanceOf(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const darker = (h: string, k: number) => "#" + rgb(h).map((v) => Math.round(v * k).toString(16).padStart(2, "0")).join("").toUpperCase();

/** Text on top of the accent: white when it is readable, otherwise near-black. */
export const onAccent = (a: string) => (contrast(a, "#FFFFFF") >= 4.5 ? "#FFFFFF" : "#111111");
/** The accent as text on the page's darker paper colour. */
export const accentText = (a: string) => { let k = 1; while (k > 0.3 && contrast(darker(a, k), "#EFEBE2") < 4.6) k -= 0.02; return darker(a, k); };
/** The accent as large text on the black menu: lightened until it is easy to read. */
export const accentLit = (a: string) => { let k = 0; const mix = () => "#" + rgb(a).map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0")).join("").toUpperCase(); while (k < 1 && contrast(mix(), "#0B0B0B") < 5.5) k += 0.04; return mix(); };

export const ACCENT_CSS = AUDIENCES.map((a) => `html[data-audience="${a.id}"]{--accent:${a.accent};--accent-text:${accentText(a.accent)};--on-accent:${onAccent(a.accent)};--lit:${accentLit(a.accent)};--crown:${crownOf(a.id).toFixed(3)};--half:${HEIGHTS[a.id][2]};--cut:${cutOf(a.id).toFixed(3)};--body:${HEIGHTS[a.id][1]}}`).join("");
