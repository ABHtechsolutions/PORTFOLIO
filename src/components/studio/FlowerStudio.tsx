"use client";

import { useCallback, useState } from "react";
import { BloomingFlower } from "@/components/blooming-flower";
import {
  DEFAULT_CONFIG, FIELDS, coerce, fmtNumber, parseCode, parsePrompt, toCode, toPrompt,
  type FieldDef, type FlowerConfig,
} from "./flowerStudioConfig";

type Source = "controls" | "prompt" | "code";

const PANEL = "rounded-2xl border border-white/10 bg-[#14161d]";
const FIELD = "w-full rounded-lg border border-white/10 bg-[#0c0d12] px-3 py-2 text-sm text-white outline-none focus:border-[#4169E1]";

export function FlowerStudio() {
  const [config, setConfig] = useState<FlowerConfig>(DEFAULT_CONFIG);
  const [prompt, setPrompt] = useState(() => toPrompt(DEFAULT_CONFIG));
  const [code, setCode] = useState(() => toCode(DEFAULT_CONFIG));
  const [tab, setTab] = useState<"prompt" | "code">("prompt");
  const [ignored, setIgnored] = useState<string[]>([]);
  const [replay, setReplay] = useState(0);
  const [copied, setCopied] = useState<"" | "prompt" | "code">("");

  /** The one place config changes. The box being typed in is left alone so the caret never jumps. */
  const update = useCallback((next: FlowerConfig, from: Source) => {
    setConfig(next);
    if (from !== "prompt") setPrompt(toPrompt(next));
    if (from !== "code") setCode(toCode(next));
  }, []);

  const setField = (key: keyof FlowerConfig, value: string | number | boolean | undefined) => {
    setIgnored([]);
    update({ ...config, [key]: value } as FlowerConfig, "controls");
  };

  const onPrompt = (text: string) => {
    setPrompt(text);
    const r = parsePrompt(text);
    setIgnored(r.ignored);
    update({ ...config, ...r.patch }, "prompt");
  };
  const onCode = (text: string) => {
    setCode(text);
    const r = parseCode(text);
    setIgnored(r.ignored);
    update({ ...config, ...r.patch }, "code");
  };
  const normalise = () => {
    setPrompt(toPrompt(config));
    setCode(toCode(config));
    setIgnored([]);
  };

  const copy = async (what: "prompt" | "code") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? code : prompt);
      setCopied(what);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      /* clipboard blocked: the text stays selectable in the editor */
    }
  };

  const manual = config.bloomProgress !== undefined;

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 py-6">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-[#202E86]/60">Component studio</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#10183F] sm:text-4xl">Blooming Flower</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => copy("prompt")} className="rounded-full border border-[#10183F]/20 px-5 py-2.5 text-sm font-medium text-[#10183F] hover:bg-[#10183F]/5">{copied === "prompt" ? "Copied" : "Copy prompt"}</button>
          <button type="button" onClick={() => copy("code")} className="rounded-full bg-[#10183F] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#202E86]">{copied === "code" ? "Copied" : "Copy code"}</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <div className="relative h-[min(68svh,640px)] min-h-[360px] overflow-hidden rounded-2xl border border-white/10" style={{ background: config.backgroundColor }}>
            <BloomingFlower key={replay} {...config} />
            <button type="button" onClick={() => setReplay((n) => n + 1)} aria-label="Replay the bloom" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-lg bg-white/10 text-white backdrop-blur hover:bg-white/20">
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
            </button>
          </div>

          <div className={PANEL}>
            <div className="flex items-center justify-between border-b border-white/10 px-2">
              <div role="tablist" aria-label="Editors" className="flex">
                {(["prompt", "code"] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`px-4 py-3 text-sm font-medium capitalize ${tab === t ? "text-white" : "text-white/50 hover:text-white/80"}`}>{t}</button>
                ))}
              </div>
              <p aria-live="polite" className="pr-3 text-xs text-white/50">
                {ignored.length ? `Ignored: ${ignored.join(", ")}` : "Edit here or use the controls: everything stays in sync"}
              </p>
            </div>
            {tab === "prompt" ? (
              <textarea aria-label="Prompt" spellCheck={false} value={prompt} onChange={(e) => onPrompt(e.target.value)} onBlur={normalise} className={`${FIELD} h-[300px] resize-y rounded-none border-0 bg-transparent font-mono text-[13px] leading-relaxed`} />
            ) : (
              <textarea aria-label="Code" spellCheck={false} value={code} onChange={(e) => onCode(e.target.value)} onBlur={normalise} className={`${FIELD} h-[300px] resize-y rounded-none border-0 bg-transparent font-mono text-[13px] leading-relaxed`} />
            )}
          </div>
        </div>

        <aside aria-label="Customise" className={`${PANEL} h-fit p-4`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Customise</h2>
            <button type="button" onClick={() => { setIgnored([]); update(DEFAULT_CONFIG, "controls"); }} className="text-xs text-white/60 underline-offset-2 hover:text-white hover:underline">Reset</button>
          </div>
          <div className="space-y-3">
            {FIELDS.map((f) => <Control key={f.key as string} f={f} value={config[f.key]} onChange={(v) => setField(f.key, v)} />)}
            <div className="border-t border-white/10 pt-3">
              <label className="flex items-center justify-between text-sm text-white/80">
                Manual bloom
                <input type="checkbox" checked={manual} onChange={(e) => setField("bloomProgress", e.target.checked ? 0.5 : undefined)} className="h-4 w-4 accent-[#4169E1]" />
              </label>
              {manual && (
                <div className="mt-2 flex items-center gap-3">
                  <input aria-label="Bloom progress" type="range" min={0} max={1} step={0.01} value={config.bloomProgress ?? 0} onChange={(e) => setField("bloomProgress", Number(e.target.value))} className="h-1 flex-1 accent-[#4169E1]" />
                  <span className="w-10 text-right text-xs tabular-nums text-white/70">{fmtNumber(config.bloomProgress ?? 0)}</span>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Control({ f, value, onChange }: { f: FieldDef; value: unknown; onChange: (v: string | number | boolean) => void }) {
  const id = `ctl-${f.key as string}`;
  if (f.type === "color") {
    return (
      <div className="grid grid-cols-[112px_1fr] items-center gap-3">
        <label htmlFor={id} className="text-sm text-white/80">{f.label}</label>
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#0c0d12] p-1.5">
          <input id={id} type="color" value={String(value)} onChange={(e) => onChange(e.target.value)} className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0" />
          <input aria-label={`${f.label} hex`} value={String(value).toUpperCase()} onChange={(e) => { const v = coerce(f, e.target.value); if (typeof v === "string") onChange(v); }} spellCheck={false} className="w-full bg-transparent font-mono text-sm text-white outline-none" />
        </div>
      </div>
    );
  }
  if (f.type === "boolean") {
    return (
      <label className="flex items-center justify-between text-sm text-white/80">
        {f.label}
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#4169E1]" />
      </label>
    );
  }
  return (
    <div className="grid grid-cols-[112px_1fr_44px] items-center gap-3">
      <label htmlFor={id} className="text-sm text-white/80">{f.label}</label>
      <input id={id} type="range" min={f.min} max={f.max} step={f.step} value={Number(value)} onChange={(e) => onChange(Number(e.target.value))} className="h-1 w-full accent-[#4169E1]" />
      <span className="text-right text-xs tabular-nums text-white/70">{fmtNumber(Number(value))}</span>
    </div>
  );
}
