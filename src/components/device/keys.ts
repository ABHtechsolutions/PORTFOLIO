/** The nine keys of the ABH handheld and what each one types. The same for every visitor. */
export type Key = { id: string; label: string; color: string; icon: string; template: string; concept: string };
export const KEYS: Key[] = [
  { id: "customers", label: "Customers", color: "#F26A1B", icon: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-5 3.500-7.500 8-7.500s8 2.500 8 7.500", template: "Speaks to everybody at once.", concept: "Speaks to the people who buy from you." },
  { id: "look", label: "Look", color: "#C04384", icon: "M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", template: "Looks like other sites with the same theme.", concept: "Looks like your business." },
  { id: "words", label: "Words", color: "#D93A2B", icon: "M4 6h16M4 12h16M4 18h9", template: "Your words are cut to fit the boxes.", concept: "The boxes are drawn around your words." },
  { id: "pages", label: "Pages", color: "#2F55E8", icon: "M7 3h7l5 5v13H7ZM14 3v5h5", template: "Has pages you may never need.", concept: "Has only the pages with a job to do." },
  { id: "idea", label: "Idea", color: "#F2A900", icon: "M9 18h6M10 21h4M8 14.500a6 6 0 1 1 8 0c-.8.8-1 1.500-1 2.500H9c0-1-.2-1.700-1-2.500Z", template: "Starts with a finished layout.", concept: "Starts with one idea about you." },
  { id: "memory", label: "Memory", color: "#7B3FC4", icon: "M12 20.500S3.500 15.500 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 6.500-8.500 11.500-8.500 11.500Z", template: "Easy to mix up with the next one.", concept: "Easy to remember, because it is yours." },
  { id: "code", label: "Code", color: "#17804E", icon: "M8 7l-5 5 5 5M16 7l5 5-5 5", template: "Carries features nobody uses.", concept: "Carries only what your site needs." },
  { id: "layout", label: "Layout", color: "#0A9BD1", icon: "M3 4h18v16H3ZM3 10h18M10 10v10", template: "One order for every business.", concept: "The order your visitors need." },
  { id: "growth", label: "Growth", color: "#6FAE1B", icon: "M5 20v-6M12 20V9M19 20V4", template: "Grows until the theme says stop.", concept: "Grows when your business does." },
];

/** Letters of five by seven dots, one byte for every column. */
const F: Record<string, number[]> = { A: [126, 17, 17, 17, 126], B: [127, 73, 73, 73, 54], C: [62, 65, 65, 65, 34], D: [127, 65, 65, 34, 28], E: [127, 73, 73, 73, 65], F: [127, 9, 9, 9, 1], G: [62, 65, 73, 73, 122], H: [127, 8, 8, 8, 127], I: [0, 65, 127, 65, 0], J: [32, 64, 65, 63, 1], K: [127, 8, 20, 34, 65], L: [127, 64, 64, 64, 64], M: [127, 2, 12, 2, 127], N: [127, 4, 8, 16, 127], O: [62, 65, 65, 65, 62], P: [127, 9, 9, 9, 6], Q: [62, 65, 81, 33, 94], R: [127, 9, 25, 41, 70], S: [70, 73, 73, 73, 49], T: [1, 1, 127, 1, 1], U: [63, 64, 64, 64, 63], V: [31, 32, 64, 32, 31], W: [63, 64, 56, 64, 63], X: [99, 20, 8, 20, 99], Y: [7, 8, 112, 8, 7], Z: [97, 81, 73, 69, 67], ".": [0, 96, 96, 0, 0], ",": [0, 80, 48, 0, 0], "'": [0, 5, 3, 0, 0], "?": [2, 1, 81, 9, 6], "!": [0, 0, 95, 0, 0], ":": [0, 54, 54, 0, 0], "-": [8, 8, 8, 8, 8], "/": [32, 16, 8, 4, 2] };
export const glyph = (c: string) => F[c.toUpperCase()] ?? null;

/** How many letters fit in one line, and how many lines on the screen. */
export const COLS = 21, ROWS = 8;
/** Breaks a sentence between words. */
export function wrap(text: string, cols = COLS): string[] { const out: string[] = []; let l = ""; for (const w of text.split(" ")) { if (l && l.length + 1 + w.length > cols) { out.push(l); l = w; } else l = l ? `${l} ${w}` : w; } return l ? [...out, l] : out; }
export type Mode = "template" | "concept";
/** The lines on the screen; `dim` ones are drawn weaker. */
export function linesOf(k: Key | null, mode: Mode): { text: string; dim: boolean }[] {
  if (!k) return [{ text: "ABH", dim: false }, { text: "", dim: true }, ...wrap(mode === "concept" ? "Nine keys. Nine reasons. Press one." : "All grey. All the same. Press one.").map((text) => ({ text, dim: false }))];
  return [{ text: `${k.label}:`, dim: false }, ...wrap(`Template - ${k.template}`).map((text) => ({ text, dim: mode === "concept" })), { text: "", dim: true }, ...wrap(`Concept - ${k.concept}`).map((text) => ({ text, dim: mode === "template" }))];
}

/** The device leans back a little so its thickness shows; places on the page follow the same lean. */
export const LEAN = 0.24;
/** Height on the picture of a point `y` up the device and `z` above its middle. */
export const seenY = (y: number, z = 0.42) => y * Math.cos(LEAN) + z * Math.sin(LEAN);

/** Where everything is on the device, in units of the 3D world, middle of the body at 0, 0. Wide for computers, tall for phones. */
export type Box = { x: number; y: number; w: number; h: number };
export type Plan = { body: Box; screen: Box; keys: Box[]; dial: Box; modes: [Box, Box]; view: { w: number; h: number } };
const grid = (x: number, y: number, s: number, g: number): Box[] => KEYS.map((_, i) => ({ x: x + (i % 3) * (s + g), y: y - Math.floor(i / 3) * (s + g), w: s, h: s }));
export const WIDE: Plan = { body: { x: 0, y: 0, w: 7.4, h: 3.9 }, screen: { x: -1.55, y: 0.5, w: 3.72, h: 2.26 }, keys: grid(0.99, 1.05, 0.84, 0.18), dial: { x: -0.23, y: -1.25, w: 0.98, h: 0.98 }, modes: [{ x: -2.78, y: -1.25, w: 1.18, h: 0.56 }, { x: -1.58, y: -1.25, w: 1.18, h: 0.56 }], view: { w: 8, h: 4.7 } };
export const HIGH: Plan = { body: { x: 0, y: 0, w: 3.9, h: 7.5 }, screen: { x: 0, y: 2.25, w: 3.3, h: 2.26 }, keys: grid(-1.09, -0.6, 0.91, 0.18), dial: { x: 1.17, y: 0.52, w: 0.92, h: 0.92 }, modes: [{ x: -1.1, y: 0.52, w: 1.06, h: 0.52 }, { x: -0.02, y: 0.52, w: 1.06, h: 0.52 }], view: { w: 4.2, h: 8.1 } };
