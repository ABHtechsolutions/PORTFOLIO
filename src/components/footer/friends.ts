import type { AudienceId } from "@/data/audiences";
import type { Body, Hand } from "@/components/people/pose";

export type SlotId = "chef" | "shop" | "point" | "student" | "rest";
/** A place in the group: where somebody is, which way they face, how they sit or stand, and what they say. Lengths are in units of the 3D world: a standing person is about two high. */
export type Slot = { id: SlotId; who: AudienceId; line: string; x: number; z: number; turn: number; body: Body; wave: { side: "L" | "R"; hand: Hand }; look: [number, number]; /** Turn of the head on top of the look. */ head?: number; /** The part of the picture that reacts, in percent: left, top, width, height. */ area: [number, number, number, number] };
export const WIDE = 6.3, TALL = 2.36;
/** The picture for phones shows three of them: how wide it is, and where its middle is. */
export const NARROW = 3.72, MIDDLE = -0.09;

export const SLOTS: Slot[] = [
  { id: "chef", who: "restaurant", line: "Hungry for a website?", x: -2.36, z: 0.1, turn: 0.72, look: [-0.35, 0.05], area: [2, 26, 24, 72], wave: { side: "R", hand: { to: [-0.42, 1.0, 0.12], dir: [-0.1, 1, 0], palm: [-0.3, 0, 1], pole: [-0.8, -1, 0] } },
    body: { hips: [0, 0.47, 0], tip: [0.02, 0, 0], spine: [0.05, 0, 0], L: { to: [0.13, 0.76, 0.4], dir: [-0.2, 0.1, 1], palm: [0, 1, 0], pole: [0.7, -1, -0.2] }, R: { to: [-0.13, 0.76, 0.4], dir: [0.2, 0.1, 1], palm: [0, 1, 0], pole: [-0.7, -1, -0.2] }, footL: { to: [0.09, 0.108, 0.36], pole: [0.15, 1, 1] }, footR: { to: [-0.1, 0.2, -0.34], pitch: 1.15, pole: [0, -1, 1] } } },
  { id: "shop", who: "shop-owner", line: "Orders, please!", x: -1.02, z: 0, turn: 0.12, look: [0.3, -0.05], area: [27, 6, 15, 92], wave: { side: "L", hand: { to: [0.4, 1.62, 0.12], dir: [0.1, 1, 0], palm: [0, 0, 1], pole: [0.8, -1, 0] } },
    body: { hips: [0.03, 0.88, 0], tip: [0, 0, 0.05], spine: [0, 0, 0.05], chest: [0, 0, 0.04], L: { to: [0.2, 0.96, 0.07], dir: [-0.8, -0.5, 0.3], palm: [-0.5, 0, -1], pole: [1, 0.1, -0.5] }, R: { to: [-0.42, 0.94, 0.06], dir: [-0.35, -0.12, 1], palm: [0, -1, 0], pole: [-0.6, 0.1, -1] }, footL: { to: [-0.09, 0.115, 0.13], yaw: -0.15, pole: [0.1, 0, 1] }, footR: { to: [-0.05, 0.108, -0.05], yaw: -0.25, pole: [-0.1, 0, 1] } } },
  { id: "point", who: "startup", line: "That button. Right there.", x: 0.3, z: 0.14, turn: 0.1, look: [-0.1, 0.55], area: [47, 14, 16, 84], wave: { side: "L", hand: { to: [0.42, 1.12, 0.14], dir: [0.12, 1, 0], palm: [0, 0, 1], pole: [0.8, -1, 0] } },
    body: { hips: [0, 0.47, 0], spine: [-0.03, 0, -0.05], chest: [-0.05, 0, -0.1], head: [0, 0, -0.04], L: { to: [0.13, 0.62, 0.3], dir: [-0.2, -0.2, 1], palm: [0, -1, 0], pole: [1, -0.2, -0.3] }, R: { to: [-0.2, 1.3, 0.1], dir: [0, 1, 0], palm: [0, 0, 1], pole: [-1, 0, 0] }, footL: { to: [0.12, 0.108, 0.34], yaw: 0.15, pole: [0.2, 1, 1] }, footR: { to: [-0.12, 0.2, -0.34], pitch: 1.15, pole: [-0.1, -1, 1] } } },
  { id: "student", who: "college", line: "One portal. Finally.", x: 1.1, z: 0.08, turn: 0.62, look: [-0.25, -0.4], area: [63, 42, 14, 56], wave: { side: "R", hand: { to: [-0.4, 0.72, 0.14], dir: [-0.1, 1, 0], palm: [-0.3, 0, 1], pole: [-0.8, -1, 0] } },
    body: { hips: [0, 0.12, 0], tip: [-0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.12, 0, 0], L: { to: [0.13, 0.42, 0.3], dir: [-0.35, -0.1, 1], palm: [0, -1, 0], pole: [1, -0.6, -0.4] }, R: { to: [-0.13, 0.42, 0.3], dir: [0.35, -0.1, 1], palm: [0, -1, 0], pole: [-1, -0.6, -0.4] }, footL: { to: [0.12, 0.108, 0.56], pole: [0.25, 1, 0.2] }, footR: { to: [-0.12, 0.108, 0.5], pole: [-0.25, 1, 0.2] } } },
  { id: "rest", who: "developer", line: "Five more minutes.", x: 2.42, z: 0.1, turn: 1.2, look: [-0.55, 0.2], head: -0.75, area: [76, 44, 23, 54], wave: { side: "R", hand: { to: [-0.3, 0.72, -0.2], dir: [-0.2, 1, 0.1], palm: [-1, 0, 0.3], pole: [-0.6, -1, 0] } },
    body: { hips: [0, 0.12, 0], tip: [-1.02, 0, 0], spine: [-0.12, 0, 0], chest: [0.1, 0, 0], head: [0.25, 0, 0], L: { to: [0.13, 0.6, -0.62], dir: [-1, 0.1, 0.1], palm: [0, 0.4, 1], pole: [1, 0.5, 0] }, R: { to: [-0.13, 0.58, -0.62], dir: [1, 0.1, 0.1], palm: [0, 0.4, 1], pole: [-0.5, -1, 0.1] }, footL: { to: [0.09, 0.66, 0.44], pitch: -0.75, pole: [0, 0.6, -1] }, footR: { to: [-0.1, 0.108, 0.46], pole: [0, 1, 0.2] } } },
];
/** The visitor's own character points at the button. Whoever normally sits where they come from swaps places with the founder. */
export const castFor = (id: AudienceId | undefined): AudienceId[] => SLOTS.map((s) => (s.id === "point" ? id ?? "startup" : s.who === id ? "startup" : s.who));
/** On phones three of them are enough. */
export const TRIO: SlotId[] = ["shop", "point", "student"];
