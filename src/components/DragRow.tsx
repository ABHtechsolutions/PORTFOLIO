"use client";
import { useRef } from "react";
import { Icon } from "./Icon";

/** Horizontally draggable gallery with keyboard + button scrolling. */
export function DragRow({ children, label }: { children: React.ReactNode; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, moved: false, startX: 0, startLeft: 0 });

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") return; // touch uses native scrolling
    drag.current = { down: true, moved: false, startX: e.clientX, startLeft: ref.current!.scrollLeft };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; const el = ref.current!;
    if (!d.down) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; el.classList.add("dragging"); el.setPointerCapture(e.pointerId); }
    if (d.moved) el.scrollLeft = d.startLeft - dx;
  };
  const onUp = (e: React.PointerEvent) => {
    const el = ref.current!;
    drag.current.down = false;
    el.classList.remove("dragging");
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
  };
  const by = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2">
        <button type="button" className="icon-btn" aria-label={`Scroll ${label} left`} onClick={() => by(-1)}><Icon name="arrow-left" /></button>
        <button type="button" className="icon-btn" aria-label={`Scroll ${label} right`} onClick={() => by(1)}><Icon name="arrow-right" /></button>
      </div>
      <div ref={ref} role="region" aria-label={label} tabIndex={0} className="row-scroll"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onClickCapture={(e) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false; } }}>
        {children}
      </div>
    </div>
  );
}
