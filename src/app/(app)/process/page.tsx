import { STAGES } from "@/data/process";
import { PageHero } from "@/components/site/PageHero";
import { Section } from "@/components/site/SectionHeading";
import { ContactBand } from "@/components/site/ContactBand";

export const metadata = { title: "Process", description: "Seven clear steps from first call to launch: what we do, what you give us and what you receive." };

export default function Process() {
  const col = (h: string, list: string[]) => <div><h3 className="text-[13px] text-[var(--quiet)]">{h}</h3><ul className="mt-3 space-y-2 text-[15px] text-[#111111]">{list.map((x) => <li key={x}>{x}</li>)}</ul></div>;
  return (
    <>
      <PageHero eyebrow="Process" title="Seven steps, from first call to support." lead="At every step you know what we do, what we need from you and what you receive." />
      {STAGES.map((s) => (
        <Section key={s.n} guide="process">
          <div className="grid gap-10 md:grid-cols-[1fr_2fr] md:gap-20" data-guide-step data-reveal>
            <div><p className="text-sm text-[var(--quiet)]">{s.n}</p><h2 className="mt-2 text-3xl font-medium tracking-[-0.03em] md:text-4xl">{s.title}</h2><p className="mt-3 text-[var(--quiet)]">{s.short}</p></div>
            <div className="grid gap-8 sm:grid-cols-3">{col("What we do", s.we)}{col("What you give us", s.you)}{col("What you receive", s.get)}</div>
          </div>
        </Section>
      ))}
      <ContactBand />
    </>
  );
}
