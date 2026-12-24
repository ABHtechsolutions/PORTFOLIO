"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { GuideToggle } from "@/components/guide/GuideToggle";
import { MENU, SITE } from "@/data/site";
import { scrollUp } from "@/lib/scroll";
import { Button } from "./Button";
import { FootCrew, type CrewHandle } from "@/components/footer/FootCrew";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The end of every page: a big invitation, and five friends who are quite sure which button you should press. */
export function SiteFooter() {
  const root = useRef<HTMLElement>(null), go = useRef<HTMLDivElement>(null), crew = useRef<CrewHandle>(null);
  // the words bounce in once the footer is reached
  useEffect(() => {
    const el = root.current; if (!el || calm()) return; const q = gsap.utils.selector(el), tl = gsap.timeline({ paused: true }).from(q("[data-word]"), { yPercent: 130, rotation: 5, duration: 0.7, ease: "back.out(2)", stagger: 0.1 }, 0.1).from(q("[data-soft]"), { opacity: 0, y: 12, duration: 0.45, stagger: 0.07, clearProps: "transform,opacity" }, 0.4);
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { tl.play(); io.disconnect(); } }, { rootMargin: "0px 0px -25% 0px" }); io.observe(el); return () => { io.disconnect(); tl.revert(); };
  }, []);
  const eye = (v: boolean) => crew.current?.button(v);
  return (
    <footer ref={root} className="foot" data-guide-off>
      <h2 className="foot-title" aria-label="Let’s build yours!">{["Let’s", "build", "yours!"].map((w) => <span key={w} aria-hidden><span data-word>{w}</span></span>)}</h2>
      <p data-soft className="foot-line">You bring the business. We’ll bring the idea.</p>
      <div className="foot-go"><div ref={go} data-soft onPointerEnter={() => eye(true)} onPointerLeave={() => eye(false)} onFocus={() => eye(true)} onBlur={() => eye(false)}><Button href="/contact" className="min-h-12">Tell us your idea</Button></div><div data-soft><Button href={SITE.chatHref} variant="outline" className="min-h-12">WhatsApp us</Button></div></div>
      <FootCrew ref={crew} target={go} />
      <div className="foot-row">
        <p className="foot-name">{SITE.name}</p>
        <nav aria-label="Footer"><ul>{MENU.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul></nav>
        <a href={SITE.phoneHref}>{SITE.phone}</a>
        {SITE.emailIsPlaceholder ? <span>[YOUR EMAIL]</span> : <a href={`mailto:${SITE.email}`}>{SITE.email}</a>}
        <span>{SITE.addressIsPlaceholder ? "[YOUR ADDRESS]" : SITE.address}</span>
      </div>
      <div className="foot-last"><p>© {new Date().getFullYear()} {SITE.name}</p><GuideToggle /><button type="button" onClick={() => { crew.current?.up(); scrollUp(calm()); }}>Back to top</button></div>
    </footer>
  );
}
