import Link from "next/link";

export function PageHero({ eyebrow, title, lead, crumbs, children }: {
  eyebrow: string; title: string; lead?: string; crumbs?: { href: string; label: string }[]; children?: React.ReactNode;
}) {
  return (
    <section className="px-5 pb-[64px] pt-[72px] md:px-10 md:pb-[90px] md:pt-[104px]">
      <div className="mx-auto col max-w-[1180px]">
        <p className="mb-6 h-tag">
          {crumbs?.map((c) => <span key={c.href}><Link href={c.href} className="tap hover:text-[var(--accent-text)]">{c.label}</Link> / </span>)}
          {eyebrow}
        </p>
        <h1 className="max-w-[980px] text-[clamp(2.1rem,5.4vw,5rem)] text-[#111111]" data-split>{title}</h1>
        {lead && <p className="mt-7 max-w-[560px] text-lg leading-relaxed text-[var(--quiet)]" data-reveal>{lead}</p>}
        {children && <div className="mt-9 flex flex-wrap gap-3" data-reveal>{children}</div>}
      </div>
    </section>
  );
}
