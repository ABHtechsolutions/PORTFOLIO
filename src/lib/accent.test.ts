import { describe, expect, it } from "vitest";
import { AUDIENCES } from "@/data/audiences";
import { accentText, contrast, onAccent } from "./accent";
describe("accent colours stay readable", () => {
  for (const a of AUDIENCES) it(a.id, () => { expect(contrast(a.accent, onAccent(a.accent))).toBeGreaterThanOrEqual(4.5); expect(contrast(accentText(a.accent), "#EFEBE2")).toBeGreaterThanOrEqual(4.5); });
});
