import Link from "next/link";
import { SERVICES } from "@/data/services";
import { PageHero } from "@/components/site/PageHero";
import { Section } from "@/components/site/SectionHeading";
import { Check } from "@/components/site/Button";
import { FAQList } from "@/components/site/FAQList";
import { ContactBand } from "@/components/site/ContactBand";

export const metadata = { title: "Services", description: "Business websites, online stores and web applications from ABH Tech Solutions LLP: what is included and answers to common questions." };

export default function Services() {
  const faq = SERVICES.flatMap((s) => s.faq).slice(0, 5);
  return (
    <>
      <PageHero eyebrow="Services" title="Three things we build, done well." lead="Each one starts with a clear idea for your business." />
      {SERVICES.map((s) => (
        <Section key={s.slug} guide="services">
          <div className="grid gap-10 md:grid-cols-[1fr_1.2fr] md:gap-20">
            <div data-reveal data-guide-service={s.slug}>
              <h2 className="text-3xl font-medium tracking-[-0.03em] text-[#111111] md:text-4xl">{s.title}</h2>
              <p className="mt-4 leading-relaxed text-[var(--quiet)]">{s.short}</p>
              <p className="mt-5 border-l-2 border-[var(--accent)] pl-4 text-[#111111]"><span className="block text-[13px] text-[var(--quiet)]">The problem it solves</span>{s.problem}</p>
              <Link href={`/services/${s.slug}`} className="tap mt-6 inline-block font-medium text-[var(--accent-text)] hover:underline">Read more →</Link>
            </div>
            <div data-reveal>
              <p className="mb-4 text-[13px] text-[var(--quiet)]">What is included</p>
              <ul className="space-y-3">{s.included.map((x) => <li key={x} className="flex gap-3 text-[#111111]"><Check />{x}</li>)}</ul>
            </div>
          </div>
        </Section>
      ))}
      <Section tone="grey">
        <h2 className="mb-10 text-3xl font-medium tracking-[-0.03em] text-[#111111] md:text-4xl" data-reveal>Questions</h2>
        <FAQList items={faq} />
      </Section>
      <ContactBand />
    </>
  );
}
