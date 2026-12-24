import { PageHero } from "@/components/site/PageHero";
import { Section } from "@/components/site/SectionHeading";
import { BELIEFS, VALUES, TEAM } from "@/data/content";
import { SITE } from "@/data/site";

export const metadata = { title: "About", description: "ABH Tech Solutions LLP designs and develops concept-based websites. Our story, how we think and our team." };

export default function About() {
  return (
    <>
      <PageHero eyebrow="About" title="We build websites around one idea." lead={`${SITE.name} designs and develops concept-based websites for clients.`} />
      <Section>
        <div className="grid gap-6 md:grid-cols-[1fr_2fr] md:gap-20" data-reveal>
          <p className="h-tag">Our story</p>
          <div className="space-y-5 text-lg leading-relaxed">
            <p>We start with one clear idea for your business and shape every page around it, so visitors understand you quickly.</p>
            <p className="rounded-xl border border-dashed border-[var(--accent)] p-4 text-[15px] text-[var(--quiet)]">[YOUR FOUNDING STORY: when the company started, why, and what it has learned]</p>
          </div>
        </div>
      </Section>
      <Section tone="accent">
        <p className="mb-10 h-tag !text-inherit" data-reveal>What we believe</p>
        <ul className="space-y-8 md:space-y-12">{BELIEFS.map((b) => <li key={b} className="max-w-[900px] h-say" data-split>{b}</li>)}</ul>
      </Section>
      <Section tone="grey">
        <p className="mb-10 h-tag" data-reveal>How we think</p>
        <dl className="grid gap-4 md:grid-cols-2">
          {VALUES.map((v) => <div key={v.t} className="flex min-h-[190px] flex-col justify-between gap-6 rounded-[28px] bg-white p-7" data-reveal><dt className="text-2xl font-bold tracking-[-0.03em]">{v.t}</dt><dd className="text-[var(--quiet)]">{v.d}</dd></div>)}
        </dl>
      </Section>
      <Section>
        <p className="mb-10 h-tag" data-reveal>The team</p>
        <ul className="grid gap-8 sm:grid-cols-3">{TEAM.map((t, i) => <li key={i} data-reveal><span aria-hidden className="grid aspect-square w-full place-items-center rounded-[28px] bg-[var(--paper-2)] text-4xl text-[var(--quiet)]/50">?</span><p className="mt-4 font-medium">{t.name}</p><p className="text-sm text-[var(--quiet)]">{t.role}</p></li>)}</ul>
      </Section>
    </>
  );
}
