import { existsSync } from "node:fs";
import { join } from "node:path";

/** The four pictures of the restaurant page: public/process/1.webp to 4.webp. A missing one is drawn by hand instead (see Sheet.tsx). */
export const stepPictures = (): (string | null)[] => [1, 2, 3, 4].map((n) => { const f = `/process/${n}.webp`; return existsSync(join(process.cwd(), "public", f)) ? f : null; });
