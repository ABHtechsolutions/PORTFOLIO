export function SectionHeading({ eyebrow, children, lead, align = "left", as: Tag = "h2" }: {
  eyebrow?: string; children: React.ReactNode; lead?: string; align?: "center" | "left"; as?: "h1" | "h2";
}) {
  return (
    <div className={`max-w-[680px] ${align === "center" ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className="mb-4 text-[13px] text-[var(--quiet)]">{eyebrow}</p>}
      <Tag data-split className="text-[clamp(1.9rem,4.2vw,3.6rem)] text-[#111111]">{children}</Tag>
      {lead && <p data-reveal className="mt-5 text-base leading-relaxed text-[var(--quiet)]">{lead}</p>}
    </div>
  );
}
/** Wrapper for one screen: thin divider on top, generous padding, 1180px content. */
export function Section({ children, id, tone = "white", className = "", guide }: { guide?: string; children: React.ReactNode; id?: string; tone?: "white" | "grey" | "accent"; className?: string }) {
  return (
    <section data-guide={guide} id={id} className={`border-t border-[var(--rule)] px-5 py-[72px] md:px-10 md:py-[104px] ${tone === "grey" ? "bg-[var(--paper-2)]" : tone === "accent" ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--paper)]"} ${className}`}>
      <div className="mx-auto col max-w-[1180px]">{children}</div>
    </section>
  );
}
