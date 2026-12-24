export function SectionHeading({ eyebrow, children, lead, align = "left", as: Tag = "h2" }: {
  eyebrow?: string; children: React.ReactNode; lead?: string; align?: "center" | "left"; as?: "h1" | "h2";
}) {
  return (
    <div className={`max-w-[680px] ${align === "center" ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className="mb-4 text-[13px] text-[var(--quiet)]">{eyebrow}</p>}
      <Tag data-split className="text-[clamp(2rem,4.4vw,3.4rem)] font-medium leading-[1.08] tracking-[-0.03em] text-[#111111]">{children}</Tag>
      {lead && <p data-reveal className="mt-5 text-base leading-relaxed text-[var(--quiet)]">{lead}</p>}
    </div>
  );
}
/** Wrapper for one screen: thin divider on top, generous padding, 1040px content. */
export function Section({ children, id, tone = "white", className = "", guide }: { guide?: string; children: React.ReactNode; id?: string; tone?: "white" | "grey"; className?: string }) {
  return (
    <section data-guide={guide} id={id} className={`border-t border-[var(--rule)] px-6 py-[110px] md:py-[150px] ${tone === "grey" ? "bg-[var(--paper-2)]" : "bg-[var(--paper)]"} ${className}`}>
      <div className="mx-auto max-w-[1040px]">{children}</div>
    </section>
  );
}
