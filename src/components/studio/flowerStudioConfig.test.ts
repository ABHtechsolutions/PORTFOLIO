import { describe, expect, it } from "vitest";
import { DEFAULT_CONFIG, parseCode, parsePrompt, toCode, toPrompt, coerce, FIELDS } from "./flowerStudioConfig";

describe("flower studio sync", () => {
  it("round-trips the config through the generated code", () => {
    const c = { ...DEFAULT_CONFIG, petalColor: "#112233", petalCount: 11, loop: true, bloomProgress: 0.4 };
    const r = parseCode(toCode(c));
    expect(r.ignored).toEqual([]);
    expect({ ...DEFAULT_CONFIG, ...r.patch }).toEqual(c);
  });
  it("round-trips the config through the generated prompt", () => {
    const c = { ...DEFAULT_CONFIG, stemColor: "#abcdef", flowerSize: 1.25, autoBloom: false };
    const r = parsePrompt(toPrompt(c));
    expect(r.ignored).toEqual([]);
    expect({ ...DEFAULT_CONFIG, ...r.patch }).toEqual(c);
  });
  it("accepts loose wording in the prompt and clamps numbers", () => {
    const r = parsePrompt("Petal colour: #f00\nPetal count = 99\nwind - 0.5\nnonsense line");
    expect(r.patch).toMatchObject({ petalColor: "#ff0000", petalCount: 14, windIntensity: 0.5 });
  });
  it("ignores invalid values", () => {
    const r = parsePrompt("petalColor: banana\nloop: maybe");
    expect(r.patch).toEqual({});
    expect(r.ignored).toEqual(["petalColor", "loop"]);
  });
  it("reads bare boolean props in code", () => {
    const r = parseCode("<BloomingFlower loop interactive={false} />");
    expect(r.patch).toMatchObject({ loop: true, interactive: false });
  });
  it("every field has a validator", () => {
    for (const f of FIELDS) expect(coerce(f, f.type === "color" ? "#fff" : f.type === "boolean" ? "true" : "1")).toBeDefined();
  });
});
