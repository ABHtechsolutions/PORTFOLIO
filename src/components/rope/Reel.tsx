"use client";
import { forwardRef } from "react";
import { COUNT, strip } from "./frames";
import { cell } from "./walker";

/** One character of `size` pixels, standing with its feet at 0,0. Moving the long strip behind the small window changes the pose. */
export const Reel = forwardRef<HTMLImageElement, { id: string; size: number; onHave?: (yes: boolean) => void }>(function Reel({ id, size, onHave }, ref) {
  return (
    <span className="rope-cell" style={{ ...cell(size), "--count": COUNT } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a strip of small ready-made pictures, moved with transform */}
      <img key={id} ref={(n) => { if (typeof ref === "function") ref(n); else if (ref) ref.current = n; if (n?.complete) onHave?.(n.naturalWidth > 0); }} src={strip(id)} alt="" draggable={false} className="rope-reel" onLoad={() => onHave?.(true)} onError={() => onHave?.(false)} />
    </span>
  );
});
