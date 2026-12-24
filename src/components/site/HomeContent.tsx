import Link from "next/link";
import { Hero } from "./Hero";
import { AboutTeam } from "@/components/about/AboutTeam";
import { Steps } from "@/components/steps/Steps";
import { Devices } from "./Scenes";
import { Section, SectionHeading } from "./SectionHeading";
import { Desk } from "@/components/work/Desk";
import { Tear } from "./Tear";
import { HandSteps } from "@/components/hand/HandSteps";
import { ContactBand } from "./ContactBand";
import { ServicesGrid } from "@/components/services/ServicesGrid";
import { COMPARE } from "@/data/content";
import type { AudienceId } from "@/data/audiences";

export function HomeContent({ audience }: { audience?: AudienceId }) {
  return (
    <>
      <Hero initial={audience} />
      <Tear paper="var(--hero-paper)" />
      <AboutTeam />
      <Tear paper="var(--accent)" kind={1} />
      <Steps />
      <Tear paper="#111014" kind={2} />
      <ServicesGrid />
      <Tear paper="#D5CDBF" />

      <Section id="about" className="overflow-x-clip">
        <div className="grid items-center gap-10 md:grid-cols-[1fr_1.15fr] md:gap-12">
          <div>
            <SectionHeading>We design it, then we build it.</SectionHeading>
            <p className="mt-6 max-w-[420px] text-lg leading-relaxed text-[var(--quiet)]" data-reveal>ABH Tech Solutions LLP plans, designs and develops websites. One team takes your idea from the first conversation to a live site that works on phone, tablet and desktop.</p>
            <p className="mt-7" data-reveal><Link href="/about" className="tap font-medium text-[var(--accent-text)] hover:underline">How we think →</Link></p>
          </div>
          <Devices />
        </div>
      </Section>

      <Tear paper="var(--paper)" kind={1} />
      <Desk />
      <Tear paper="#FFFFFF" kind={2} />
      <HandSteps />

      <Tear paper="var(--accent)" next="var(--paper-2)" />
      <Section guide="why" id="why" tone="grey">
        <SectionHeading lead="A template gives every business the same starting point. A concept starts from yours.">Why a concept beats a template.</SectionHeading>
        <div className="mt-14" data-reveal>
          <table className="w-full table-fixed border-collapse text-sm md:text-base text-left">
            <thead><tr ><th scope="col" className="w-[25%] md:w-[22%] pb-4 font-normal"><span className="sr-only">Topic</span></th><th scope="col" className="pb-4 font-normal text-[var(--quiet)]">Template</th><th scope="col" className="rounded-t-2xl bg-[var(--accent)] px-3 py-4 md:px-5 font-medium text-[var(--on-accent)]">Concept</th></tr></thead>
            <tbody>{COMPARE.map((r) => <tr key={r.t} className="border-t border-[#D3CDBF] align-top"><th scope="row" className="py-5 pr-4 font-medium">{r.t}</th><td className="py-5 pr-4 text-[var(--quiet)]">{r.template}</td><td className="bg-[var(--paper)] px-3 py-5 md:px-5 font-medium">{r.concept}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Tear paper="var(--paper-2)" kind={1} />
      <ContactBand title="We start with your idea." />
    </>
  );
}
