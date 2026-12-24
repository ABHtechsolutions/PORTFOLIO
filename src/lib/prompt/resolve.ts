export type PromptVariable = {
  key: string;
  label?: string;
  required?: boolean;
  defaultValue?: string | null;
};

const TOKEN = /\{\{\s*([a-z][a-z0-9_]{0,63})\s*\}\}/g;

/** Variable keys referenced in a template, in first-appearance order, de-duplicated. */
export function extractVariableKeys(template: string): string[] {
  return [...new Set([...template.matchAll(TOKEN)].map((m) => m[1]))];
}

export type ResolveResult = { text: string; missing: string[] };

/**
 * Substitutes {{key}} tokens. Pure: never mutates the template, so the saved original
 * is untouched. Values are inserted literally (single pass), so a value containing
 * "{{other}}" is not expanded again.
 */
export function resolvePrompt(
  template: string,
  values: Record<string, string | undefined>,
  variables: PromptVariable[] = [],
): ResolveResult {
  const defaults = new Map(variables.map((v) => [v.key, v.defaultValue ?? undefined]));
  const required = new Set(variables.filter((v) => v.required).map((v) => v.key));
  const missing = new Set<string>();
  const text = template.replace(TOKEN, (token, key: string) => {
    const supplied = values[key];
    const value = supplied !== undefined && supplied !== "" ? supplied : defaults.get(key);
    if (value === undefined || value === "") {
      if (required.has(key) || !defaults.has(key)) missing.add(key);
      return token; // leave visible so the gap is obvious in the preview
    }
    return value;
  });
  return { text, missing: [...missing] };
}
