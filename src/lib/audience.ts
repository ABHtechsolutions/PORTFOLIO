"use client";
import { useSyncExternalStore } from "react";
import { getAudience, type AudienceId } from "@/data/audiences";

/** The choice lives on <html data-audience> (so CSS can colour the page before React loads) and in localStorage. */
export const KEY = "abh-audience";
const EVENT = "abh:audience", GATE = "abh:gate";

const sub = (name: string) => (cb: () => void) => { window.addEventListener(name, cb); return () => window.removeEventListener(name, cb); };
const subAudience = sub(EVENT), subGate = sub(GATE);

export function useAudience(fallback?: AudienceId) {
  const id = useSyncExternalStore(subAudience, () => document.documentElement.dataset.audience ?? "", () => fallback ?? "");
  return getAudience(id);
}
/** True while a full-screen "who are you" view covers the page: the old character screen ("open") or the opening with the roaming people ("people"). */
export function useGateOpen() {
  return useSyncExternalStore(subGate, () => !!document.documentElement.dataset.gate, () => false);
}
export function useGateKind() {
  return useSyncExternalStore(subGate, () => document.documentElement.dataset.gate ?? "", () => "");
}
/** `save: false` colours the page behind a full-screen view without remembering the choice yet. */
export function chooseAudience(id: AudienceId | null, save = true) {
  const el = document.documentElement;
  if (id) el.dataset.audience = id; else delete el.dataset.audience;
  if (save) try { localStorage.setItem(KEY, id ?? "none"); } catch { /* private mode: the choice lasts for this page only */ }
  window.dispatchEvent(new Event(EVENT));
}
/** Error pages can rebuild <html> and drop its attributes, so the choice is put back from storage. */
export function restoreAudience() {
  const el = document.documentElement; if (el.dataset.audience) return;
  try { const a = getAudience(localStorage.getItem(KEY)); if (a) { el.dataset.audience = a.id; window.dispatchEvent(new Event(EVENT)); } } catch { /* storage blocked */ }
}
export function setGate(open: boolean, kind: "open" | "people" = "open") {
  if (open) document.documentElement.dataset.gate = kind; else delete document.documentElement.dataset.gate;
  window.dispatchEvent(new Event(GATE));
}
