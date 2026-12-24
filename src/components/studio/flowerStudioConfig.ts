import { DEFAULT_PROPS as BLOOMING_FLOWER_DEFAULTS, type BloomingFlowerProps } from "@/components/blooming-flower/types";

/**
 * Single source of truth for the Blooming Flower studio. The controls, the
 * generated prompt and the generated code are all derived from, and parsed back
 * into, this one config, so editing any of them updates the other two.
 */
export type FlowerConfig = Required<Omit<BloomingFlowerProps, "className" | "style" | "bloomProgress">> & {
  bloomProgress?: number;
};

export type FieldDef =
  | { key: keyof FlowerConfig; label: string; type: "color" }
  | { key: keyof FlowerConfig; label: string; type: "number"; min: number; max: number; step: number }
  | { key: keyof FlowerConfig; label: string; type: "boolean" };

export const FIELDS: FieldDef[] = [
  { key: "backgroundColor", label: "Background", type: "color" },
  { key: "petalColor", label: "Petal colour", type: "color" },
  { key: "centerColor", label: "Centre colour", type: "color" },
  { key: "stemColor", label: "Stem colour", type: "color" },
  { key: "petalCount", label: "Petal count", type: "number", min: 5, max: 14, step: 1 },
  { key: "petalLayers", label: "Petal layers", type: "number", min: 2, max: 6, step: 1 },
  { key: "flowerSize", label: "Flower size", type: "number", min: 0.6, max: 1.5, step: 0.05 },
  { key: "bloomDuration", label: "Bloom duration (s)", type: "number", min: 2, max: 20, step: 0.5 },
  { key: "windIntensity", label: "Wind", type: "number", min: 0, max: 3, step: 0.1 },
  { key: "rotationSpeed", label: "Rotation speed", type: "number", min: 0, max: 3, step: 0.1 },
  { key: "lightingIntensity", label: "Lighting", type: "number", min: 0.3, max: 2, step: 0.05 },
  { key: "autoBloom", label: "Auto bloom", type: "boolean" },
  { key: "loop", label: "Loop", type: "boolean" },
  { key: "interactive", label: "Interactive", type: "boolean" },
  { key: "scrollControlled", label: "Scroll controlled", type: "boolean" },
];

export const DEFAULT_CONFIG: FlowerConfig = { ...BLOOMING_FLOWER_DEFAULTS };

const PROGRESS: FieldDef = { key: "bloomProgress", label: "Bloom progress", type: "number", min: 0, max: 1, step: 0.01 };
const ALL: FieldDef[] = [...FIELDS, PROGRESS];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const ALIASES: Record<string, string> = {
  petalcolour: "petalColor", centrecolour: "centerColor", centercolour: "centerColor", centrecolor: "centerColor",
  stemcolour: "stemColor", backgroundcolour: "backgroundColor", background: "backgroundColor",
  size: "flowerSize", duration: "bloomDuration", wind: "windIntensity", lighting: "lightingIntensity",
  rotation: "rotationSpeed", petals: "petalCount", layers: "petalLayers", progress: "bloomProgress",
  autobloom: "autoBloom", scroll: "scrollControlled",
};
const BY_NAME = new Map<string, FieldDef>();
for (const f of ALL) {
  BY_NAME.set(norm(f.key as string), f);
  BY_NAME.set(norm(f.label), f);
}
for (const [a, k] of Object.entries(ALIASES)) {
  const f = ALL.find((x) => x.key === k);
  if (f) BY_NAME.set(a, f);
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Validate one raw value for a field. Returns undefined when it is not acceptable. */
export function coerce(f: FieldDef, raw: string): string | number | boolean | undefined {
  const v = raw.trim().replace(/^["'`]|["'`,;]+$/g, "").trim();
  if (f.type === "color") {
    const h = v.startsWith("#") ? v : `#${v}`;
    return HEX.test(h) ? (h.length === 4 ? "#" + [...h.slice(1)].map((c) => c + c).join("") : h).toLowerCase() : undefined;
  }
  if (f.type === "boolean") {
    if (/^(true|yes|on)$/i.test(v)) return true;
    if (/^(false|no|off)$/i.test(v)) return false;
    return undefined;
  }
  const n = Number(v);
  if (v === "" || !Number.isFinite(n)) return undefined;
  const clamped = Math.min(f.max, Math.max(f.min, n));
  return Math.round(clamped / f.step) * f.step === clamped ? clamped : Number((Math.round(clamped / f.step) * f.step).toFixed(3));
}

export interface ParseResult {
  patch: Partial<FlowerConfig>;
  ignored: string[];
}

function apply(result: ParseResult, name: string, raw: string) {
  const f = BY_NAME.get(norm(name));
  if (!f) return;
  const val = coerce(f, raw);
  if (val === undefined) result.ignored.push(name);
  else (result.patch as Record<string, unknown>)[f.key as string] = val;
}

/** Read `key: value` / `key = value` lines (also "Petal colour - #fff"). */
export function parsePrompt(text: string): ParseResult {
  const result: ParseResult = { patch: {}, ignored: [] };
  for (const line of text.split("\n")) {
    const m = line.match(/^[\s\-*•\d.)]*([A-Za-z][A-Za-z ()]*?)\s*[:=\-–]\s*(.+?)\s*$/);
    if (m) apply(result, m[1].replace(/\(.*?\)/g, ""), m[2]);
  }
  return result;
}

/** Read the props of the first <BloomingFlower ... /> in a code snippet. */
export function parseCode(code: string): ParseResult {
  const result: ParseResult = { patch: {}, ignored: [] };
  const tag = code.match(/<BloomingFlower\b([\s\S]*?)\/?>/);
  if (!tag) return result;
  const body = tag[1];
  const re = /([A-Za-z]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([^{}]*)\})/g;
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    seen.add(m[1]);
    apply(result, m[1], (m[2] ?? m[3] ?? m[4] ?? "").trim());
  }
  const bare = body.replace(re, " ").match(/\b[A-Za-z]+\b/g) ?? [];
  for (const b of bare) if (!seen.has(b)) apply(result, b, "true");
  return result;
}

export function fmtNumber(n: number) {
  return String(Number(n.toFixed(3)));
}

export function toPrompt(c: FlowerConfig): string {
  const lines = ["Create a premium 3D blooming flower component (React Three Fiber) with these settings:"];
  for (const f of FIELDS) lines.push(`- ${f.key as string}: ${typeof c[f.key] === "number" ? fmtNumber(c[f.key] as number) : String(c[f.key])}`);
  if (c.bloomProgress !== undefined) lines.push(`- bloomProgress: ${fmtNumber(c.bloomProgress)}`);
  lines.push("", "Closed bud first, outer petals open first, gentle wind, click to toggle, mouse parallax.");
  return lines.join("\n");
}

export function toCode(c: FlowerConfig): string {
  const props = FIELDS.map((f) => {
    const v = c[f.key];
    if (f.type === "color") return `      ${f.key as string}="${String(v)}"`;
    return `      ${f.key as string}={${typeof v === "number" ? fmtNumber(v) : String(v)}}`;
  });
  if (c.bloomProgress !== undefined) props.push(`      bloomProgress={${fmtNumber(c.bloomProgress)}}`);
  return `import { BloomingFlower } from "@/components/blooming-flower";

export default function Hero() {
  return (
    <div style={{ height: "100vh" }}>
      <BloomingFlower
${props.join("\n")}
      />
    </div>
  );
}
`;
}
