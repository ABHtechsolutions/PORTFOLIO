import type { Camera, Object3D, WebGLRenderer } from "three";
import { expect, test } from "vitest";
import { warmUp } from "./warmUp";

test("waits for the slow one, and does not trip over one that was taken away", async () => {
  let looks = 0; const slow = {}, gone = {}, props = new Map<object, object>([[slow, { currentProgram: { isReady: () => ++looks > 3 } }], [gone, {}]]);
  const gl = { compile: () => new Set([slow, gone]), properties: { get: (m: object) => props.get(m) }, extensions: { has: () => true } } as unknown as WebGLRenderer;
  await warmUp(gl, {} as Object3D, {} as Camera); expect(looks).toBe(4);
});
