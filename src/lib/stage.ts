"use client";
import { useSyncExternalStore } from "react";
import { setGate } from "./audience";

/**
 * What the opening screen and the hero behind it need to know about each other. "flying": somebody was chosen and the colour covers
 * the screen, so the hero prepares that person behind it. "landed": the hero is ready, and the colour may clear.
 */
type Guest = "" | "flying" | "landed";
type Link = { guest: Guest; /** the tip of the marker on the screen, where the colour goes */ at?: { x: number; y: number } };
const NONE: Link = { guest: "" }, EVENT = "abh:stage";
let link = NONE, quick = false;

/** How finely the hero's large character is sculpted. */
export const heroFine = (low: boolean) => (low ? 0.5 : 0.74);

export const linkStage = (v: Link) => { if (v.guest === link.guest) return; link = v; window.dispatchEvent(new Event(EVENT)); };
export const useStage = () => useSyncExternalStore((cb) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb); }, () => link, () => NONE);
/** Where the colour of the opening screen shrinks to. */
export const landing = () => link.at;
/** The hero plays its opening for a character that was just chosen, however often. */
export const arriveQuickly = () => { quick = true; };
export const isQuick = () => { const q = quick; quick = false; return q; };
/** "Change character": the opening screen is loaded again. Nothing of it stays in memory in between. */
export const chooseAgain = () => { window.scrollTo(0, 0); setGate(true, "people"); };
