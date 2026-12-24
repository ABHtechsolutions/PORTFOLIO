import Link from "next/link";
import type { CardItem } from "@/lib/library/queries";
import { DragRow } from "./DragRow";
import { ItemCard } from "./ItemCard";

export function Shelf({ id, eyebrow, title, blurb, href, items, emptyText, emptyCta, tone = "white" }: {
  id: string; eyebrow: string; title: React.ReactNode; blurb: string; href: string;
  items: CardItem[]; emptyText: string; emptyCta: { href: string; label: string }; tone?: "white" | "ice";
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={`bp section gutter ${tone === "ice" ? "bg-page" : "bg-canvas"}`}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4" data-reveal>
        <div className="max-w-xl">
          <span className="tag-box">{eyebrow.toLowerCase()}</span>
          <h2 id={`${id}-h`} className="heading mt-5 text-4xl sm:text-5xl">{title}</h2>
          <p className="mt-3 text-muted">{blurb}</p>
        </div>
        <Link href={href} className="btn btn-secondary">View all</Link>
      </div>
      {items.length > 0 ? (
        <DragRow label={eyebrow}>{items.map((i) => <ItemCard key={i.id} item={i} />)}</DragRow>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-line bg-canvas p-8 sm:p-10" data-reveal>
          <p className="max-w-md text-muted">{emptyText}</p>
          <Link href={emptyCta.href} className="btn btn-primary mt-5">{emptyCta.label}</Link>
        </div>
      )}
    </section>
  );
}
