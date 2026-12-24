/** Where the page is in the section: 0 empty table, 1 to 4 that many sheets on it, 5 the row. `d` is the way scrolled since the section stopped, in screens. */
export const TURNS = [0.24, 0.68, 1.12, 1.56];
/** Screens of scrolling while the section holds still. The same number stands in globals.css (330svh, less the one screen it fills). */
export const HOLD = 2.3;
/** `here` says that the section fills enough of the screen for the first sheet. */
export const stateAt = (d: number, here: boolean) => (d > 0 || here ? 1 + TURNS.filter((t) => d >= t).length : 0);
/** Which sheet is seen next after a swipe: to the left the next step, to the right the one before. */
export const after = (front: number, way: 1 | -1) => (front + way + 4) % 4;
/** How the sheets lie on the pile: the way off the middle, as a part of the sheet's width, and the angle. No two are the same. */
export const REST = [{ x: -0.042, y: -0.034, a: -4.2 }, { x: 0.034, y: 0.03, a: 2.7 }, { x: -0.026, y: 0.022, a: -1.9 }, { x: 0.004, y: -0.008, a: 0.9 }];
