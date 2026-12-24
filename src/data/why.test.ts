import { expect, it } from "vitest";
import { AUDIENCES } from "./audiences";
import { WHY } from "./why";
it("every kind of business has its own reasons, without invented numbers", () => { for (const a of AUDIENCES) { const w = WHY[a.id]; expect(w.helps).toHaveLength(3); expect(w.build).toHaveLength(3); expect(JSON.stringify(w)).not.toMatch(/\d|%/); } expect(new Set(Object.values(WHY).map((w) => w.problem)).size).toBe(AUDIENCES.length); });
