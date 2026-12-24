/** The small pictures of one character on the rope, side by side in public/characters/rope/<id>.webp. Made by scripts/rope.mjs, shown by Walker.tsx. */
export const FRAMES = { stand: [0], walk: [1, 2, 3, 4, 5, 6, 7, 8], wobble: [9, 10], wave: [11, 12], sit: [13, 14, 15], climb: [16, 17] } as const;
export const COUNT = 18;
/** One picture in the character's own world: how wide and high it is, and how far below the feet it starts (the legs hang there when they sit). */
export const CELL = { w: 1.7, h: 3, low: 0.6 };
/** A person is about this high in their own world. */
export const TALL = 2.15;
export const strip = (id: string) => `/characters/rope/${id}.webp?v=1`;
