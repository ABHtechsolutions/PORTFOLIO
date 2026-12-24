import { afterEach, beforeEach, expect, test, vi } from "vitest";

let effect: () => () => void;
vi.mock("react", () => ({ useEffect: (f: () => () => void) => { effect = f; } }));
import { useDispose } from "./useDispose";

beforeEach(() => { vi.useFakeTimers(); }); afterEach(() => { vi.useRealTimers(); });

test("keeps things when React mounts again straight away, and frees them once when they are really gone", () => {
  const dispose = vi.fn(); useDispose({ dispose });
  const off = effect(); off(); const off2 = effect(); vi.runAllTimers(); expect(dispose).not.toHaveBeenCalled();
  off2(); vi.runAllTimers(); expect(dispose).toHaveBeenCalledTimes(1);
});
test("frees every member of a set", () => {
  const a = { dispose: vi.fn() }, b = { dispose: vi.fn() }; useDispose({ a, b }); effect()(); vi.runAllTimers();
  expect(a.dispose).toHaveBeenCalledTimes(1); expect(b.dispose).toHaveBeenCalledTimes(1);
});
