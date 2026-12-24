import type { Faq } from "@/data/services";

/** Native <details> accordion: works without JavaScript and is keyboard accessible. */
export function FAQList({ items }: { items: Faq[] }) {
  return (
    <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
      {items.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-left text-lg font-medium text-[#111111] [&::-webkit-details-marker]:hidden">
            {f.q}
            <span aria-hidden className="text-2xl font-normal leading-none text-[var(--quiet)] transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="max-w-[640px] pb-6 text-[15px] leading-relaxed text-[var(--quiet)]">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
