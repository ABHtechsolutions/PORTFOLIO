import Link from "next/link";

export function PageHero({ eyebrow, title, lead, crumbs, children }: {
  eyebrow: string; title: string; lead?: string; crumbs?: { href: string; label: string }[]; children?: React.ReactNode;
}) {
  return (
    <section className="px-6 pb-[90px] pt-[90px] md:pb-[120px] md:pt-[130px]">
      <div className="mx-auto max-w-[1040px]">
        <p className="mb-6 text-[13px] text-[var(--quiet)]">
          {crumbs?.map((c) => <span key={c.href}><Link href={c.href} className="tap hover:text-[var(--accent-text)]">{c.label}</Link> / </span>)}
          {eyebrow}
        </p>
        <h1 className="max-w-[820px] text-[clamp(2.4rem,6vw,4.8rem)] font-medium leading-[1.04] tracking-[-0.035em] text-[#111111]" data-split>{title}</h1>
        {lead && <p className="mt-7 max-w-[560px] text-lg leading-relaxed text-[var(--quiet)]" data-reveal>{lead}</p>}
        {children && <div className="mt-9 flex flex-wrap gap-3" data-reveal>{children}</div>}
      </div>
    </section>
  );
}
