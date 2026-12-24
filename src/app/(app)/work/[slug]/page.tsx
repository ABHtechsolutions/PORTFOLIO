import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PROJECTS, getProject } from "@/data/projects";
import { PageHero } from "@/components/site/PageHero";
import { Section } from "@/components/site/SectionHeading";
import { Check } from "@/components/site/Button";
import { ConceptPreview } from "@/components/site/ConceptPreview";
import { ContactBand } from "@/components/site/ContactBand";

export const dynamicParams = false;
export const generateStaticParams = () => PROJECTS.map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const p = getProject((await params).slug);
  return p ? { title: `${p.title}: concept design`, description: p.line } : {};
}

export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];
  const block = (label: string, body: React.ReactNode) => (
    <div className="grid gap-4 md:grid-cols-[1fr_2fr] md:gap-20" data-reveal><p className="text-[13px] text-[var(--quiet)]">{label}</p><div className="text-lg leading-relaxed text-[#111111]">{body}</div></div>
  );
  return (
    <>
      <PageHero eyebrow={p.title} title={p.line} crumbs={[{ href: "/work", label: "Concepts" }]}>
        {p.kind === "concept" && <span className="rounded-full border border-[var(--rule)] px-4 py-1.5 text-[13px] text-[var(--quiet)]">Concept design, not client work</span>}
      </PageHero>
      <section className="px-6 pb-[110px]"><div data-flip-target className="mx-auto max-w-[1040px] overflow-hidden rounded-2xl"><ConceptPreview kind={p.preview} /></div></section>
      <Section><div className="space-y-14">
        {block("The need", p.need)}
        {block("The concept", p.concept)}
        {block("Design choices", <ul className="space-y-3">{p.design.map((d) => <li key={d} className="flex gap-3"><Check />{d}</li>)}</ul>)}
        {block("Features", <ul className="space-y-3">{p.features.map((d) => <li key={d} className="flex gap-3"><Check />{d}</li>)}</ul>)}
        {block("The result", p.result)}
      </div></Section>
      <Section tone="grey"><Link href={`/work/${next.slug}`} className="block" data-reveal><p className="text-[13px] text-[var(--quiet)]">Next concept</p><p className="mt-2 text-4xl font-medium tracking-[-0.035em] hover:text-[var(--accent-text)] md:text-5xl">{next.title} →</p></Link></Section>
      <ContactBand />
    </>
  );
}
