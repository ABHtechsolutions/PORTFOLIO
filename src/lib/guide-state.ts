"use client";
import { useSyncExternalStore } from "react";

const KEY = "abh-guide", EVENT = "abh:guide";
const read = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
const sub = (cb: () => void) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb); };
/** Whether the visitor wants the guide. Remembered between visits. */
export const useGuideOn = () => useSyncExternalStore(sub, read, () => false);
export function setGuideOn(on: boolean) { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* lasts for this page only */ } window.dispatchEvent(new Event(EVENT)); }
