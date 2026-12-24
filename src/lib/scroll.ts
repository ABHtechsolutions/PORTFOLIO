import type Lenis from "lenis";
/** The smooth scrolling of the page, when there is any. Everything that moves the page goes through here, so the two never pull against each other. */
let smooth: Lenis | null = null;
export const setSmooth = (l: Lenis | null) => { smooth = l; };
let jumped = -1e9;
/** True right after the page was moved by the site itself, not by the visitor. */
export const justJumped = () => performance.now() - jumped < 120;
export const jumpTo = (y: number) => { jumped = performance.now(); if (smooth) smooth.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); };
/** Stops or frees the page behind a full-screen layer. */
export const holdPage = (stop: boolean) => { if (stop) smooth?.stop(); else smooth?.start(); };
/** Travels back to the top. It starts gently, so the people in the footer can be seen looking up. */
export const scrollUp = (calm: boolean) => { if (smooth) smooth.scrollTo(0, { duration: 1.5, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), force: true }); else window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" }); };
