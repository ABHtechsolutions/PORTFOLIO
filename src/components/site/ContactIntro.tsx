"use client";
import { Button } from "./Button";
import { PageHero } from "./PageHero";
import { SITE, whatsapp } from "@/data/site";
import { useAudience } from "@/lib/audience";

/** The contact heading; the message follows the visitor's choice. */
export function ContactIntro() {
  const who = useAudience();
  return <PageHero eyebrow="Contact" title="Tell us your idea." lead="Call us, message us on WhatsApp, or send the short form. We reply with the next step."><Button href={SITE.phoneHref}>Call {SITE.phone}</Button><Button href={whatsapp(who?.whatsapp)} variant="outline">WhatsApp</Button></PageHero>;
}
