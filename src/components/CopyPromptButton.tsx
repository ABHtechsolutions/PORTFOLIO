"use client";
import { useState } from "react";
import { Icon } from "./Icon";

type State = "idle" | "copied" | "empty" | "error";

export function CopyPromptButton({ itemId, className = "btn btn-primary", label = "Copy prompt" }: { itemId: string; className?: string; label?: string }) {
  const [state, setState] = useState<State>("idle");
  async function copy() {
    try {
      const res = await fetch(`/api/items/${itemId}/prompt`, { method: "POST" });
      if (res.status === 404) return flash("empty");
      if (!res.ok) return flash("error");
      const { text } = (await res.json()) as { text: string };
      await navigator.clipboard.writeText(text);
      flash("copied");
    } catch { flash("error"); }
  }
  const flash = (s: State) => { setState(s); setTimeout(() => setState("idle"), 1800); };
  const text = { idle: label, copied: "Copied", empty: "No prompt saved", error: "Copy failed" }[state];
  return (
    <button type="button" onClick={copy} className={className}>
      {state === "copied" ? <span className="pop"><Icon name="check" size={16} /></span> : <Icon name="copy" size={16} />}
      <span aria-live="polite">{text}</span>
    </button>
  );
}
