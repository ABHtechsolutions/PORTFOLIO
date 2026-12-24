import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SERVICES, getService } from "@/data/services";
import { STAGES } from "@/data/process";
import { PROJECTS } from "@/data/projects";
import { PageHero } from "@/components/site/PageHero";
import { Section } from "@/components/site/SectionHeading";
import { Check } from "@/components/site/Button";
import { ConceptPreview } from "@/components/site/ConceptPreview";
import { FAQList } from "@/components/site/FAQList";

export const dynamicParams = false;
export const generateStaticParams = () => SERVICES.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const s = getService((await params).slug);
  return s ? { title: s.title, description: `${s.short} ${s.problem}` } : {};
}

export default async function ServiceDetail({ params }: PageProps<"/services/[slug]">) {
  const s = getService((await params).slug);
  if (!s) notFound();
  const related = PROJECTS.filter((p) => s.related.includes(p.slug));
  return (
    <>
      <PageHero eyebrow={s.title} title={s.short} lead={s.problem} crumbs={[{ href: "/services", label: "Services" }]} />
      <Section>
        <div className="grid gap-4 md:grid-cols-2">
          <div data-reveal className="rounded-[28px] bg-white p-7 md:p-9"><p className="mb-4 h-tag">Who it is for</p><ul className="space-y-3">{s.forWho.map((x) => <li key={x} className="flex gap-3"><Check />{x}</li>)}</ul></div>
          <div data-reveal className="rounded-[28px] bg-white p-7 md:p-9"><p className="mb-4 h-tag">What is included</p><ul className="space-y-3">{s.included.map((x) => <li key={x} className="flex gap-3"><Check />{x}</li>)}</ul></div>
        </div>
      </Section>
      <Section tone="grey">
        <div className="grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-20">
          <div data-reveal><h2 className="h-mid">How it works</h2><p className="mt-4 text-[var(--quiet)]">Seven steps, the same for every project.</p><Link href="/process" className="tap mt-5 inline-block font-medium text-[var(--accent-text)] hover:underline">What we do and what you give us →</Link></div>
          <ol className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">{STAGES.map(({ n, title: t }) => <li key={n} className="flex gap-6 py-4"><span className="text-sm text-[var(--quiet)]">{n}</span><span className="text-xl font-medium">{t}</span></li>)}</ol>
        </div>
      </Section>
      {related.length > 0 && (
        <Section>
          <h2 className="mb-10 h-mid" data-reveal>Related concepts</h2>
          <div className="grid gap-8 md:grid-cols-2">{related.map((p) => (
            <Link key={p.slug} href={`/work/${p.slug}`} data-flip className="group block" data-reveal>
              <div data-flip-media className="overflow-hidden rounded-2xl"><ConceptPreview kind={p.preview} className="transition-transform duration-500 group-hover:scale-[1.02]" /></div>
              <p className="mt-4 font-medium">{p.title}</p><p className="text-sm text-[var(--quiet)]">Concept design</p>
            </Link>))}</div>
        </Section>
      )}
      <Section tone="grey"><h2 className="mb-10 h-mid" data-reveal>Questions</h2><FAQList items={s.faq} /></Section>
    </>
  );
}
