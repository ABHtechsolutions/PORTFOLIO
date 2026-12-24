import { expect, test } from "vitest";
import { after, HOLD, REST, stateAt, TURNS } from "./pile";
test("one sheet more at each turn, and the same way back", () => {
  expect(stateAt(-1, false)).toBe(0); expect(stateAt(-0.3, true)).toBe(1); expect(stateAt(0.1, false)).toBe(1);
  expect(TURNS.map((t) => stateAt(t, true))).toEqual([2, 3, 4, 5]); expect(TURNS.map((t) => stateAt(t - 0.01, true))).toEqual([1, 2, 3, 4]);
});
test("the row can be looked at before the page goes on", () => expect(HOLD - TURNS[3]).toBeGreaterThan(0.5));
test("swiping goes round", () => { expect([0, 1, 2, 3].map((n) => after(n, 1))).toEqual([1, 2, 3, 0]); expect(after(0, -1)).toBe(3); });
test("no sheet lies straight or on the same spot as another", () => { expect(REST.every((r) => r.a !== 0)).toBe(true); expect(new Set(REST.map((r) => `${r.x} ${r.y}`)).size).toBe(4); });
