"use client";
import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { setFavourite } from "@/app/actions";
import type { CardItem } from "@/lib/library/queries";
import { CopyPromptButton } from "./CopyPromptButton";
import { Logo } from "./Logo";

const TYPE_LABEL: Record<string, string> = { section: "Section", prompt: "Prompt", motion: "Motion", code: "Component", template: "Template" };

function GalleryCard({ item }: { item: CardItem }) {
  const [fav, setFav] = useOptimistic(item.is_favourite);
  const [, start] = useTransition();
  const toggle = () => start(async () => { setFav(!fav); await setFavourite(item.id, !fav); });
  const shown = item.tags.slice(0, 1), extra = item.tags.length - shown.length;
  return (
    <article className="group relative" data-reveal>
      <Link href={`/library/${item.id}`} aria-label={`Preview ${item.title}`} className="relative block aspect-[16/10] overflow-hidden rounded-[22px] bg-selected">
        <div className="thumb-inner absolute inset-0 grid place-items-center transition-transform duration-500 group-hover:scale-[1.04]">
          <Logo className="h-14 w-14 opacity-70" />
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-black/45 px-3 py-1 text-[13px] font-medium text-white backdrop-blur-md">{TYPE_LABEL[item.item_type] ?? item.item_type}</span>
        <span className="absolute bottom-3 left-3 flex items-center gap-1.5">
          {shown.map((t) => <span key={t} className="rounded-full bg-black/45 px-3 py-1 text-[13px] font-medium text-white backdrop-blur-md">{t}</span>)}
          {extra > 0 && <span className="rounded-full bg-black/45 px-2.5 py-1 text-[13px] font-medium text-white backdrop-blur-md">+{extra}</span>}
          {item.tags.length === 0 && <span className="rounded-full bg-black/35 px-3 py-1 text-[12px] text-white/90 backdrop-blur-md">No preview image yet</span>}
        </span>
      </Link>
      {/* quick actions */}
      <div className="absolute right-3 top-3 flex gap-2 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <button type="button" className="icon-btn !h-9 !w-9 bg-white/90" aria-pressed={fav} aria-label={fav ? "Remove from favourites" : "Add to favourites"} onClick={toggle}>
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill={fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /></svg>
        </button>
      </div>
      <div className="absolute bottom-[4.9rem] right-3 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <CopyPromptButton itemId={item.id} className="btn btn-primary !min-h-9 !px-3.5 !text-[13px]" label="Copy prompt" />
      </div>
      <h3 className="mt-3 text-xl tracking-[-0.01em] text-ink">{item.title}</h3>
      <p className="text-[17px] text-muted">{item.category ?? "Uncategorised"}</p>
    </article>
  );
}

export function Gallery({ items }: { items: CardItem[] }) {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("All");
  const chips = useMemo(() => ["All", ...Array.from(new Set(items.flatMap((i) => [i.category, TYPE_LABEL[i.item_type], ...i.tags]).filter((x): x is string => Boolean(x))))], [items]);
  const list = items.filter((i) => {
    const hay = [i.title, i.category, i.description, ...i.tags].join(" ").toLowerCase();
    return (tag === "All" || i.category === tag || TYPE_LABEL[i.item_type] === tag || i.tags.includes(tag)) && hay.includes(q.trim().toLowerCase());
  });
  return (
    <section id="featured" aria-label="Gallery" className="gutter bg-canvas pb-20 pt-10">
      <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between" data-reveal>
        <h2 className="heading text-3xl sm:text-4xl">All <em>designs</em></h2>
        <label className="relative block w-full lg:max-w-[640px]">
          <span className="sr-only">Search the gallery</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search.."
            className="h-14 w-full rounded-full border border-ink/70 bg-transparent px-7 pr-14 text-lg outline-none placeholder:text-muted focus:ring-2 focus:ring-action/40" />
          <svg aria-hidden className="absolute right-6 top-1/2 -translate-y-1/2" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        </label>
      </div>
      <div className="mb-9 flex flex-wrap gap-2.5" role="group" aria-label="Filter" data-reveal>
        {chips.map((c) => (
          <button key={c} type="button" aria-pressed={tag === c} onClick={() => setTag(c)}
            className={`rounded-full border px-4 py-1.5 text-[15px] transition-colors ${tag === c ? "border-ink bg-ink text-white" : "border-ink/70 text-ink hover:bg-ink/5"}`}>{c}</button>
        ))}
      </div>
      {list.length > 0 ? (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {list.map((i) => <GalleryCard key={i.id} item={i} />)}
        </div>
      ) : (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-line p-8 text-muted">
          {items.length === 0 ? "Nothing saved yet. Add a design to start your gallery." : "Nothing matches that search."}
        </p>
      )}
    </section>
  );
}
