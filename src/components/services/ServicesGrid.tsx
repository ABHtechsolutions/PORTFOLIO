import Link from "next/link";
import { Button } from "@/components/site/Button";
import { SERVICES } from "@/data/services";
import { AppArt, BagArt, IdeaArt, KeyArt, ScreensArt, ShopArt } from "./art";

const LOOK = [{ wide: true, Art: ShopArt, big: "Your business, open day and night." }, { wide: false, Art: BagArt, big: "Shopping made simple." }, { wide: false, Art: AppArt, big: "Less paperwork. More work." }];
const Arrow = () => <span aria-hidden className="inline-block transition-transform duration-300 group-hover:translate-x-1.5">→</span>;
function Card({ label, title, text, link, href, wide, slug, children }: { label: string; title: string; text: string; link: string; href: string; wide: boolean; slug?: string; children: React.ReactNode }) {
  return (
    <li className={wide ? "sv-wide" : ""} data-reveal data-guide-service={slug}>
      <Link href={href} className={`sv-card group ${wide ? "sv-card-wide" : ""}`}>
        <span className="sv-label">{label}</span><span className="sv-art">{children}</span>
        <div className="sv-text"><h3>{title}</h3><p className="sv-line">{text}</p><span className="sv-more">{link} <Arrow /></span></div>
      </Link>
    </li>
  );
}
/** What ABH builds, right after the four steps. The first three cards are the services themselves. */
export function ServicesGrid() {
  return (
    <section id="services" data-guide="services" className="services-grid" aria-labelledby="services-title">
      <div className="mx-auto max-w-[1180px]">
        <div className="text-center"><h2 id="services-title" className="text-[clamp(2.7rem,6.6vw,6rem)] font-extrabold leading-[0.98] tracking-[-0.055em] text-[#14170F]" data-split>What we build. <span className="block text-[#5D594D]">Built around you.</span></h2><p className="mx-auto mt-5 max-w-[520px] text-lg text-[#45433A]" data-reveal>Three things we make, and how we get them to you.</p></div>
        <ul className="sv-list">
          {SERVICES.map((s, i) => { const { wide, Art, big } = LOOK[i % LOOK.length]; return <Card key={s.slug} label={s.title} title={big} text={s.short} link={`More about ${s.title.toLowerCase()}`} href={`/services/${s.slug}`} wide={wide} slug={s.slug}><Art /></Card>; })}
          <Card label="Design" title="One idea. Every screen." text="Every page is designed for phone, tablet and desktop, not squeezed to fit later." link="See our concepts" href="/work" wide><ScreensArt /></Card>
          <Card label="Launch" title="Finished. Tested. Yours." text="We test the website, put it live and hand it over to you." link="See how we work" href="/process" wide><KeyArt /></Card>
          <li data-reveal><Link href="/contact" className="sv-card sv-last group"><div className="sv-text"><h3>Now tell us your idea.</h3></div><span className="sv-art"><IdeaArt /></span><span className="sv-more sv-go"><i aria-hidden>→</i>Contact us</span></Link></li>
        </ul>
        <p className="mt-10 text-center"><Button href="/services" className="min-h-12 px-8">See all services</Button></p>
      </div>
    </section>
  );
}
