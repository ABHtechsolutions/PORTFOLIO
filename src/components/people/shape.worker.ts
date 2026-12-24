import { getCharacter } from "@/components/characters/config";
import { specOf } from "./cast";
import { sculptPerson } from "./shape";

/** Sculpts people away from the page, so the page keeps moving smoothly. Sends back plain number lists without copying them. */
self.onmessage = (e: MessageEvent<{ id: string; fine: number; roam: boolean }>) => {
  const { id, fine, roam } = e.data, bin: ArrayBuffer[] = [], keep = (a: ArrayLike<number> & { buffer: ArrayBufferLike }) => { bin.push(a.buffer as ArrayBuffer); return a; };
  const parts = [...sculptPerson(specOf(getCharacter(id as Parameters<typeof getCharacter>[0]), roam), fine)].map(([slot, g]) => ({ slot, index: keep(g.index!.array), attrs: Object.entries(g.attributes).map(([name, a]) => [name, keep(a.array), a.itemSize] as const), morphs: (g.morphAttributes.position ?? []).map((m) => keep(m.array)) }));
  (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage({ id, parts }, bin);
};
