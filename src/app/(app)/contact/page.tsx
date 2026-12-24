import { ContactIntro } from "@/components/site/ContactIntro";
import { Section } from "@/components/site/SectionHeading";
import { ContactForm } from "@/components/site/ContactForm";
import { SITE } from "@/data/site";

export const metadata = { title: "Contact", description: `Tell us about your project. Call ${SITE.phone}, message us on WhatsApp or send the short form.` };


export default function Contact() {
  return (
    <>
      <ContactIntro />
      <Section guide="form">
        <div className="grid gap-14 md:grid-cols-[1.2fr_1fr] md:gap-20">
          <div data-reveal><ContactForm /></div>
          <div className="space-y-8" data-reveal>
            <dl className="space-y-5">
              <div><dt className="h-tag">Phone</dt><dd className="mt-1 text-lg"><a href={SITE.phoneHref} className="tap hover:text-[var(--accent-text)]">{SITE.phone}</a></dd></div>
              <div><dt className="h-tag">WhatsApp</dt><dd className="mt-1 text-lg"><a href={SITE.whatsappHref} target="_blank" rel="noopener noreferrer" className="tap hover:text-[var(--accent-text)]">{SITE.phone}</a></dd></div>
              <div><dt className="h-tag">Email</dt><dd className="mt-1">{SITE.emailIsPlaceholder ? "[YOUR EMAIL]" : <a href={`mailto:${SITE.email}`} className="tap hover:text-[var(--accent-text)]">{SITE.email}</a>}</dd></div>
              <div><dt className="h-tag">Address</dt><dd className="mt-1">{SITE.addressIsPlaceholder ? "[YOUR ADDRESS]" : SITE.address}</dd></div>
            </dl>
            {SITE.mapEmbedUrl
              ? <iframe title={`Map showing ${SITE.name}`} src={SITE.mapEmbedUrl} loading="lazy" className="h-64 w-full rounded-2xl border border-[var(--rule)]" />
              : <div className="grid h-64 place-items-center rounded-2xl border border-dashed border-[var(--rule)] bg-[var(--paper-2)] p-6 text-center text-sm text-[var(--quiet)]">[YOUR MAP]</div>}
          </div>
        </div>
      </Section>
    </>
  );
}
