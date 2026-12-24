"use client";
import { Button } from "./Button";
import { Section } from "./SectionHeading";
import { SITE, whatsapp } from "@/data/site";
import { useAudience } from "@/lib/audience";

export function ContactBand({ title = "Let us talk." }: { title?: string }) {
  const who = useAudience();
  return (
    <Section id="contact" guide="contact">
      <div className="text-center">
        <h2 className="text-[clamp(2.4rem,7vw,6rem)] leading-[1.02] tracking-[-0.03em] text-[#111111]" style={{ fontFamily: "var(--font-instrument), Georgia, serif" }} data-split>{title}</h2>
        <p className="mx-auto mt-6 max-w-[460px] text-lg text-[var(--quiet)]">{who?.contactLead ?? "Tell us about your business. We will reply with the next step."}</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Button href="/contact">Start a project</Button>
          <Button href={SITE.phoneHref} variant="outline">Call {SITE.phone}</Button>
          <Button href={whatsapp(who?.whatsapp)} variant="outline">WhatsApp</Button>
        </div>
      </div>
    </Section>
  );
}
