import { describe, expect, it } from "vitest";
import { extractVariableKeys, resolvePrompt } from "./resolve";

describe("resolvePrompt", () => {
  const tpl = "Build {{ section_title }} for {{brand_name}} in {{framework}}. {{brand_name}} rocks.";

  it("extracts unique keys in order", () => {
    expect(extractVariableKeys(tpl)).toEqual(["section_title", "brand_name", "framework"]);
  });
  it("replaces all occurrences", () => {
    const r = resolvePrompt(tpl, { section_title: "Hero", brand_name: "Acme", framework: "Next.js" });
    expect(r.text).toBe("Build Hero for Acme in Next.js. Acme rocks.");
    expect(r.missing).toEqual([]);
  });
  it("uses defaults and reports missing required values", () => {
    const r = resolvePrompt(tpl, { brand_name: "Acme" }, [
      { key: "framework", defaultValue: "React" },
      { key: "section_title", required: true },
    ]);
    expect(r.text).toContain("in React.");
    expect(r.text).toContain("{{section_title}}".replace("{{", "{{ ").replace("}}", " }}"));
    expect(r.missing).toEqual(["section_title"]);
  });
  it("does not re-expand injected values or mutate the template", () => {
    const copy = String(tpl);
    const r = resolvePrompt(tpl, { section_title: "{{brand_name}}", brand_name: "X", framework: "F" });
    expect(r.text.startsWith("Build {{brand_name}} for X")).toBe(true);
    expect(tpl).toBe(copy);
  });
});
