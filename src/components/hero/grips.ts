import type { Hand } from "@/components/people/pose";
import type { CharacterConfig } from "@/components/characters/config";

/** How somebody holds their own thing up beside their face: the hand, and where the thing is from the wrist. */
export type Grip = { hand: Hand; at: [number, number, number]; size: number; turn?: [number, number, number] };
const TRAY: Hand = { to: [0.4, 1.46, 0.2], dir: [0.45, 0.1, 1], palm: [0, 1, 0], pole: [0.75, -1, -0.1] }, HOLD: Hand = { to: [0.4, 1.4, 0.2], dir: [0.12, 1, 0.12], palm: [-0.1, -0.1, 1], pole: [0.8, -1, -0.1] };
const tray = (up: number, size: number, turn?: Grip["turn"]): Grip => ({ hand: TRAY, at: [0.045, up, 0.07], size, turn }), hold = (up: number, size: number, turn?: Grip["turn"], x = 0.02): Grip => ({ hand: HOLD, at: [x, up, 0.055], size, turn });
export const GRIPS: Record<CharacterConfig["prop"], Grip> = {
  parcel: tray(0.12, 0.54, [0, -0.3, 0]), plate: tray(0.045, 0.5), laptop: tray(0.05, 0.5, [0, Math.PI - 0.35, 0]), gift: tray(0.12, 0.54, [0, -0.3, 0]), bars: tray(0.1, 0.52, [0, -0.25, 0]), suitcase: tray(0.12, 0.54, [0, -0.3, 0]), camera: tray(0.1, 0.56, [0, -0.3, 0]),
  phone: hold(0.17, 0.62), clipboard: hold(0.18, 0.56), tablet: hold(0.16, 0.52), book: hold(0.16, 0.5), keyboard: hold(0.13, 0.5, [-0.5, 0, 0]), fabric: hold(0.12, 0.5), scissors: hold(0.13, 0.58), key: hold(0.105, 0.56, undefined, 0.075), pen: hold(0.13, 0.6), marker: hold(0.13, 0.6), dumbbell: hold(0.09, 0.5, undefined, 0.06), gear: hold(0.17, 0.62), balloons: hold(0.03, 0.37, [0, 0, 0.36], -0.1),
};
