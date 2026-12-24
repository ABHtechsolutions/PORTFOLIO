"use client";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { PROJECTS } from "@/data/projects";
import { ConceptPreview } from "./ConceptPreview";

const FILTERS = ["All", ...new Set(PROJECTS.map((p) => p.category))];

/** Filterable gallery. Cards glide to their new place when the filter changes. */
export function WorkGallery() {
  const [filter, setFilter] = useState("All"), root = useRef<HTMLUListElement>(null), before = useRef<Flip.FlipState | null>(null);
  const pick = (f: string) => {
    if (root.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) { gsap.registerPlugin(Flip); before.current = Flip.getState(root.current.querySelectorAll("li")); }
    setFilter(f);
  };
  useLayoutEffect(() => {
    if (!before.current) return;
    Flip.from(before.current, { duration: 0.6, ease: "power3.inOut", absolute: true, onEnter: (e) => gsap.fromTo(e, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.45 }), onLeave: (e) => gsap.to(e, { opacity: 0, scale: 0.94, duration: 0.3 }) });
    before.current = null;
  }, [filter]);
  const n = PROJECTS.filter((p) => filter === "All" || p.category === filter).length;
  return (
    <section data-guide="work" className="px-6 pb-[110px]">
      <div className="mx-auto max-w-[1240px]">
        <div role="group" aria-label="Filter concepts" className="mb-10 flex flex-wrap gap-2.5">
          {FILTERS.map((f) => <button key={f} type="button" aria-pressed={f === filter} onClick={() => pick(f)} className={`min-h-11 rounded-full border px-5 text-[15px] font-medium transition-colors ${f === filter ? "border-[#111111] bg-[#111111] text-white" : "border-[#CFC8BC] hover:border-[#111111]"}`}>{f}</button>)}
        </div>
        <p role="status" className="sr-only">{n} {n === 1 ? "concept" : "concepts"} shown</p>
        <ul ref={root} className="relative grid gap-x-7 gap-y-14 md:grid-cols-2">
          {PROJECTS.map((p) => (
            <li key={p.slug} data-flip-id={p.slug} data-guide-project={p.slug} style={{ display: filter === "All" || p.category === filter ? undefined : "none" }}>
              <Link href={`/work/${p.slug}`} data-flip data-cursor="View" className="group block">
                <div data-flip-media className="overflow-hidden rounded-2xl"><ConceptPreview kind={p.preview} className="transition-transform duration-700 group-hover:scale-[1.02]" /></div>
                <div className="mt-5 flex items-baseline justify-between gap-4"><h2 className="text-3xl font-medium tracking-[-0.03em]">{p.title}</h2><span className="shrink-0 text-[15px] text-[var(--quiet)]">{p.category}</span></div>
                <p className="mt-2 max-w-[460px] text-[var(--quiet)]">{p.line}</p>
                <p className="mt-2 text-[13px] text-[var(--quiet)]">{p.kind === "concept" ? "Concept design, not client work" : "Client project"}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
