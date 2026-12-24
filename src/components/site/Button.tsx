import Link from "next/link";

type Props = { href: string; children: React.ReactNode; variant?: "primary" | "outline"; className?: string; external?: boolean };

/** Rounded pill. Primary uses the single accent colour; outline is plain black. */
export function Button({ href, children, variant = "primary", className = "", external }: Props) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-medium transition-[background-color,color,filter] ${
    variant === "primary" ? "bg-[var(--accent)] text-[var(--on-accent)] hover:brightness-90" : "border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white"} ${className}`;
  return external || /^(tel:|mailto:|https?:)/.test(href)
    ? <a href={href} data-magnetic className={cls} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}</a>
    : <Link href={href} data-magnetic className={cls}>{children}</Link>;
}

export const Check = () => <svg aria-hidden viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
