import { PageHero } from "@/components/site/PageHero";
import { Section } from "@/components/site/SectionHeading";
import { ContactBand } from "@/components/site/ContactBand";
import { BELIEFS, VALUES, TEAM } from "@/data/content";
import { SITE } from "@/data/site";

export const metadata = { title: "About", description: "ABH Tech Solutions LLP designs and develops concept-based websites. Our story, how we think and our team." };

export default function About() {
  return (
    <>
      <PageHero eyebrow="About" title="We build websites around one idea." lead={`${SITE.name} designs and develops concept-based websites for clients.`} />
      <Section>
        <div className="grid gap-6 md:grid-cols-[1fr_2fr] md:gap-20" data-reveal>
          <p className="text-[13px] text-[var(--quiet)]">Our story</p>
          <div className="space-y-5 text-lg leading-relaxed">
            <p>We start with one clear idea for your business and shape every page around it, so visitors understand you quickly.</p>
            <p className="rounded-xl border border-dashed border-[var(--accent)] p-4 text-[15px] text-[var(--quiet)]"><b className="font-medium text-[#111111]">Placeholder:</b> add the real founding story here: when the company started, why, and what it has learned. Only add facts you can stand behind.</p>
          </div>
        </div>
      </Section>
      <Section>
        <p className="mb-10 text-[13px] text-[var(--quiet)]" data-reveal>What we believe</p>
        <ul className="space-y-8 md:space-y-12">{BELIEFS.map((b) => <li key={b} className="max-w-[900px] text-[clamp(1.7rem,3.8vw,3.2rem)] leading-[1.12] tracking-[-0.02em]" style={{ fontFamily: "var(--font-instrument), Georgia, serif" }} data-split>{b}</li>)}</ul>
      </Section>
      <Section tone="grey">
        <p className="mb-10 text-[13px] text-[var(--quiet)]" data-reveal>How we think</p>
        <dl className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
          {VALUES.map((v) => <div key={v.t} className="grid gap-2 py-7 md:grid-cols-[1fr_2fr] md:gap-20" data-reveal><dt className="text-2xl font-medium tracking-[-0.02em]">{v.t}</dt><dd className="text-[var(--quiet)]">{v.d}</dd></div>)}
        </dl>
      </Section>
      <Section>
        <p className="mb-10 text-[13px] text-[var(--quiet)]" data-reveal>Team · placeholders until real members are added</p>
        <ul className="grid gap-8 sm:grid-cols-3">{TEAM.map((t, i) => <li key={i} data-reveal><span aria-hidden className="grid aspect-square w-full place-items-center rounded-2xl bg-[var(--paper-2)] text-4xl text-[var(--quiet)]/50">?</span><p className="mt-4 font-medium">{t.name}</p><p className="text-sm text-[var(--quiet)]">{t.role}</p></li>)}</ul>
      </Section>
      <ContactBand />
    </>
  );
}
