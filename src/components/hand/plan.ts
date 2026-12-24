/** Where everything of "Seven steps in one hand" sits and when it happens. */

/** The picture of the hand. `null`: the hand drawn for the chosen character (public/hand/<character>.webp). To use your own cut-out, put its address here and set the seven places below to match it. */
export const HAND_PICTURE: string | null = null;
export const HAND_SIZE = { w: 1054, h: 1300 };

export type Sticker = { word: string; /** middle of the sticker, in percent of the picture */ x: number; y: number; /** width in percent of the picture */ w: number; tilt: number; box: [number, number]; look: "tint" | "ink" | "paper"; size: number; path: string; text?: [number, number]; arc?: string };
/** Points of a star with soft tips. */
const burst = (cx: number, cy: number, rx: number, ry: number, n: number, deep: number) => { let d = ""; for (let i = 0; i <= n * 12; i++) { const a = (i / (n * 12)) * Math.PI * 2, k = 1 - deep * (0.5 - 0.5 * Math.cos(a * n)); d += `${i ? "L" : "M"}${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}`; } return d + "Z"; };
/** In the order of the steps: little finger, ring finger, middle finger, index finger, thumb, palm, wrist. */
export const STICKERS: Sticker[] = [
  { word: "Listen", x: 14.4, y: 31.5, w: 24, tilt: -9, box: [220, 116], look: "tint", size: 34, path: "M36 14H184A24 24 0 0 1 208 38V60A24 24 0 0 1 184 84H86L58 104L60 84H36A24 24 0 0 1 12 60V38A24 24 0 0 1 36 14Z", text: [110, 61] },
  { word: "Concept", x: 31.6, y: 21.2, w: 25, tilt: 6, box: [220, 104], look: "ink", size: 28, path: "M50 14H170A38 38 0 0 1 170 90H50A38 38 0 0 1 50 14Z", text: [110, 62] },
  { word: "Design", x: 51, y: 11.4, w: 24, tilt: -5, box: [220, 104], look: "paper", size: 31, path: "M40 14H200A9 9 0 0 1 209 25L191 82A12 12 0 0 1 180 90H20A9 9 0 0 1 11 79L29 22A12 12 0 0 1 40 14Z", text: [110, 63] },
  { word: "Build", x: 70.4, y: 21.4, w: 23, tilt: 7, box: [220, 116], look: "tint", size: 41, path: "M24 30H38V20A7 7 0 0 1 45 13H69A7 7 0 0 1 76 20V30H91V20A7 7 0 0 1 98 13H122A7 7 0 0 1 129 20V30H144V20A7 7 0 0 1 151 13H175A7 7 0 0 1 182 20V30H196A11 11 0 0 1 207 41V92A11 11 0 0 1 196 103H24A11 11 0 0 1 13 92V41A11 11 0 0 1 24 30Z", text: [110, 83] },
  { word: "Test", x: 86.6, y: 47.4, w: 23, tilt: -8, box: [220, 110], look: "ink", size: 46, path: "M52 14H168A14 14 0 0 1 180 21L205 48A10 10 0 0 1 205 62L180 89A14 14 0 0 1 168 96H52A14 14 0 0 1 40 89L15 62A10 10 0 0 1 15 48L40 21A14 14 0 0 1 52 14Z", text: [110, 72] },
  { word: "Launch", x: 44.5, y: 60.5, w: 49, tilt: -7, box: [320, 226], look: "ink", size: 46, path: burst(160, 113, 146, 100, 16, 0.13), text: [160, 129] },
  { word: "Support", x: 45.8, y: 87.5, w: 38, tilt: 3, box: [320, 104], look: "tint", size: 40, path: "M20 12Q160 38 300 12A8 8 0 0 1 309 20V68A10 10 0 0 1 301 77Q160 103 19 77A10 10 0 0 1 11 68V20A8 8 0 0 1 20 12Z", arc: "M12 61Q160 87 308 61" },
];

/** What the hand says at every step. */
export const SAYS = ["I'm all ears.", "One idea. Just one.", "Ooh, colours!", "Mind the wet code.", "I pressed everything.", "And we have lift-off!", "Still here. Call me."];

/** Seconds: the hand comes up, then one stretch for every sticker, then the wave. `LAND` is how far into its stretch a sticker touches the hand. */
export const UP = 0.8, EACH = 0.9, LAND = 0.52, WAVE = 1.6;
/** The moment on the timeline that belongs to a stage: -1 nothing yet, 0 the open hand, 1 to 7 the stickers, 8 the wave. */
export const timeOf = (stage: number) => (stage < 0 ? 0 : stage <= 7 ? UP + stage * EACH : UP + 7 * EACH + WAVE);
/** How many stickers are on the hand at this moment. */
export const landedAt = (t: number) => { let n = 0; while (n < 7 && t >= UP + n * EACH + LAND - 1e-4) n++; return n; };
/** The pinned stretch is this many steps long. */
export const LENGTH = 8.8;
/** Which stage belongs to a place in the pinned stretch (0 to 1). */
export const stageAt = (p: number) => Math.max(0, Math.min(8, Math.floor(p * LENGTH + 0.8)));
/** The middle of a stage, to scroll there. */
export const placeOf = (stage: number) => Math.min(1, Math.max(0, (stage - 0.35) / LENGTH));
/** How long the way to another stage takes: one step in its own time, many steps faster, but every one of them is played. */
export const travel = (from: number, to: number) => { const d = Math.abs(to - from); return d <= EACH + 0.05 ? d : Math.min(d, 0.9 + d * 0.14); };
