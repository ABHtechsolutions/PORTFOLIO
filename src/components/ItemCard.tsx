"use client";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { setFavourite } from "@/app/actions";
import type { CardItem } from "@/lib/library/queries";
import { CopyPromptButton } from "./CopyPromptButton";
import { Icon } from "./Icon";
import { Logo } from "./Logo";

const TYPE_LABEL: Record<string, string> = { section: "Section", prompt: "Prompt", motion: "Motion", code: "Component", template: "Template" };

export function ItemCard({ item, className = "w-[300px] shrink-0 snap-start sm:w-[340px]" }: { item: CardItem; className?: string }) {
  const [fav, setFav] = useOptimistic(item.is_favourite);
  const [, start] = useTransition();
  const toggle = () => start(async () => { setFav(!fav); await setFavourite(item.id, !fav); });

  return (
    <article className={`card flex flex-col ${className}`} data-reveal>
      {/* Preview area: real screenshots/animated previews arrive with asset uploads (Phase 2). */}
      <Link href={`/library/${item.id}`} draggable={false} aria-label={`Preview ${item.title}`}
        className="relative block aspect-[4/3] overflow-hidden rounded-t-[19px] bg-page">
        <div className="thumb-inner absolute inset-0 grid place-items-center bg-selected">
          <Logo className="h-16 w-16 opacity-80" />
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-canvas px-3 py-1 text-xs font-semibold">{TYPE_LABEL[item.item_type] ?? item.item_type}</span>
        <span className="absolute bottom-3 left-3 rounded-full bg-canvas/90 px-3 py-1 text-[0.7rem] text-muted">No preview image yet</span>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <h3 className="heading text-lg leading-tight">{item.title}</h3>
          <p className="mt-1 text-sm text-muted">{item.category ?? "Uncategorised"}</p>
        </div>
        {item.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">{item.tags.map((t) => <li key={t} className="chip">{t}</li>)}</ul>
        )}
        <div className="mt-auto flex items-center gap-2 pt-1">
          <Link href={`/library/${item.id}`} className="btn btn-secondary !px-4"><Icon name="eye" size={16} />Preview</Link>
          <CopyPromptButton itemId={item.id} className="btn btn-primary !px-4 flex-1" />
          <button type="button" className="icon-btn shrink-0" aria-pressed={fav} aria-label={fav ? "Remove from favourites" : "Add to favourites"} onClick={toggle}>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill={fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /></svg>
          </button>
        </div>
      </div>
    </article>
  );
}
