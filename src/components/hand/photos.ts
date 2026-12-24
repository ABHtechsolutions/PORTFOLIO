import { existsSync } from "node:fs";
import { join } from "node:path";

/** The seven photos of the hand, one gesture for each step: public/hand/hand-1 to hand-7, as webp, png or jpg. Until all seven are there, the drawn hand is used. */
export function handPhotos(): string[] | null {
  const all = Array.from({ length: 7 }, (_, i) => ["webp", "png", "jpg", "jpeg"].map((e) => `/hand/hand-${i + 1}.${e}`).find((f) => existsSync(join(process.cwd(), "public", f))));
  return all.every((f) => f !== undefined) ? (all as string[]) : null;
}
