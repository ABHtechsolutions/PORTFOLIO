"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import Lenis from "lenis";
import { setSmooth } from "@/lib/scroll";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
type Leaving = { clone?: HTMLElement; timer: ReturnType<typeof setTimeout> };

/**
 * All page-level motion in one place. Markup opts in:
 *   data-reveal                    fades up on scroll
 *   data-split                     heading appears line by line
 *   data-magnetic                  button leans towards the cursor
 *   data-flip on a link            its [data-flip-media] picture grows into the next page's [data-flip-target]
 *   data-cursor="View"             label shown on the custom cursor
 * Nothing runs with reduced motion, and everything is visible without JavaScript.
 */
export function SiteMotion() {
  const path = usePathname(), router = useRouter();
  const curtain = useRef<HTMLDivElement>(null), dot = useRef<HTMLDivElement>(null), label = useRef<HTMLSpanElement>(null);
  const lenis = useRef<Lenis | null>(null), leaving = useRef<Leaving | null>(null);

  useEffect(() => {
    (window as unknown as { __abhMotion: boolean }).__abhMotion = true;
    if (calm()) return;
    gsap.registerPlugin(ScrollTrigger, SplitText, Flip);
    document.documentElement.classList.add("motion-ok");
    const fine = matchMedia("(pointer: fine)").matches, off: (() => void)[] = [];

    if (fine) { // smooth scrolling on desktop only; phones keep their own scrolling
      const l = new Lenis({ lerp: 0.12 }); lenis.current = l; setSmooth(l);
      l.on("scroll", ScrollTrigger.update);
      const tick = (t: number) => l.raf(t * 1000), gate = () => (document.documentElement.dataset.gate ? l.stop() : l.start());
      gsap.ticker.add(tick); gate(); window.addEventListener("abh:gate", gate);
      off.push(() => { gsap.ticker.remove(tick); window.removeEventListener("abh:gate", gate); l.destroy(); lenis.current = null; setSmooth(null); });

      const el = dot.current, tx = label.current;
      if (el && tx) {
        const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" }), y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
        let state = "";
        const move = (e: PointerEvent) => {
          if (!state) gsap.set(el, { x: e.clientX, y: e.clientY, autoAlpha: 1 });
          x(e.clientX); y(e.clientY);
          const t = e.target as Element, named = t.closest?.<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "", next = t.closest?.(".gate,.stage,.hero,.desk,.hand,.light,input,textarea,select") ? "off" : named || (t.closest?.("a,button,summary,label") ? "link" : "dot");
          if (next === state) return; state = next; tx.textContent = named;
          gsap.to(el.firstElementChild, { scale: next === "off" ? 0 : 1, width: named ? 76 : next === "link" ? 38 : 12, height: named ? 76 : next === "link" ? 38 : 12, opacity: named ? 1 : next === "link" ? 0.25 : 0.9, duration: 0.3, ease: "power3.out" });
        };
        const reset = () => { state = "x"; tx.textContent = ""; gsap.to(el.firstElementChild, { width: 12, height: 12, opacity: 0.9, duration: 0.3 }); };
        window.addEventListener("abh:page", reset); off.push(() => window.removeEventListener("abh:page", reset));
        const hide = () => gsap.to(el, { autoAlpha: 0, duration: 0.2 }), show = () => gsap.to(el, { autoAlpha: 1, duration: 0.2 });
        window.addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", hide); document.documentElement.addEventListener("pointerenter", show);
        off.push(() => { window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", hide); document.documentElement.removeEventListener("pointerenter", show); });
      }
    }
    return () => off.forEach((f) => f());
  }, []);

  // leaving a page: intercept ordinary internal links, cover the screen, then navigate
  useEffect(() => {
    if (calm()) return;
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin || a.hash || a.closest(".light") || a.pathname === location.pathname || leaving.current) return;
      e.preventDefault();
      const go = () => router.push(a.pathname + a.search), media = a.matches("[data-flip]") ? a.querySelector<HTMLElement>("[data-flip-media]") : null;
      const l: Leaving = { timer: setTimeout(() => finish(), 4000) }; leaving.current = l; lenis.current?.stop();
      if (media) {
        const r = media.getBoundingClientRect(), k = media.cloneNode(true) as HTMLElement;
        Object.assign(k.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", zIndex: "75", pointerEvents: "none" });
        k.removeAttribute("data-flip-media"); k.setAttribute("aria-hidden", "true"); document.body.appendChild(k); l.clone = k;
        gsap.to("#main", { opacity: 0, duration: 0.3, onComplete: go });
      } else gsap.fromTo(curtain.current, { visibility: "visible", clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.42, ease: "power3.inOut", onComplete: go });
    };
    const finish = () => {
      const l = leaving.current; if (!l) return; leaving.current = null; clearTimeout(l.timer); l.clone?.remove();
      gsap.set("#main", { clearProps: "opacity" }); gsap.set(curtain.current, { visibility: "hidden" }); lenis.current?.start();
    };
    window.addEventListener("click", click, true);
    return () => window.removeEventListener("click", click, true);
  }, [router]);

  // arriving on a page
  useEffect(() => {
    if (calm()) return;
    const l = leaving.current; leaving.current = null; window.dispatchEvent(new Event("abh:page"));
    if (l) {
      clearTimeout(l.timer); lenis.current?.start(); lenis.current?.scrollTo(0, { immediate: true, force: true });
      const target = document.querySelector<HTMLElement>("[data-flip-target]");
      if (l.clone) {
        const k = l.clone;
        if (target) { gsap.set(target, { visibility: "hidden" }); Flip.fit(k, target, { duration: 0.85, ease: "power3.inOut", absolute: false, onComplete: () => { gsap.set(target, { clearProps: "visibility" }); k.remove(); } }); setTimeout(() => { target.style.visibility = ""; k.remove(); }, 1400); }
        else k.remove();
        gsap.to("#main", { opacity: 1, duration: 0.5, clearProps: "opacity" });
      } else gsap.to(curtain.current, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.55, ease: "power3.inOut", onComplete: () => { gsap.set(curtain.current, { visibility: "hidden" }); } });
    }

    let dead = false; const off: (() => void)[] = [];
    const ctx = gsap.context(() => {});
    document.fonts.ready.then(() => {
      if (dead) return;
      ctx.add(() => {
        const first = document.documentElement.classList.contains("first"); document.documentElement.classList.remove("first");
        gsap.utils.toArray<HTMLElement>("[data-split]").forEach((el) => {
          if (first && el.tagName === "H1") { gsap.set(el, { visibility: "visible" }); return; } // already on screen when the page arrived
          gsap.set(el, { visibility: "visible" });
          SplitText.create(el, { type: "lines", mask: "lines", linesClass: "split-line", autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 110, duration: 0.95, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } }) });
        });
        gsap.utils.toArray<SVGElement>("[data-tear]").forEach((el, i) => gsap.fromTo(el, { scaleY: 0.22, xPercent: i % 2 ? 2.4 : -2.4 }, { scaleY: 1, xPercent: 0, ease: "none", scrollTrigger: { trigger: el.closest(".tear"), start: "top bottom", end: "top 30%", scrub: 0.4 } })); // the edge tears open while the next section comes in
        ScrollTrigger.batch("[data-reveal]", { start: "top 92%", once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, overwrite: true }) });
      });
      ScrollTrigger.refresh();
    });
    if (matchMedia("(pointer: fine)").matches) document.querySelectorAll<HTMLElement>("[data-magnetic]").forEach((el) => {
      const x = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" }), y = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
      const move = (e: MouseEvent) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.25); y((e.clientY - r.top - r.height / 2) * 0.3); }, leave = () => { x(0); y(0); };
      el.addEventListener("mousemove", move); el.addEventListener("mouseleave", leave); off.push(() => { el.removeEventListener("mousemove", move); el.removeEventListener("mouseleave", leave); });
    });
    return () => { dead = true; off.forEach((f) => f()); ctx.revert(); };
  }, [path]);

  return (
    <>
      <div ref={curtain} aria-hidden className="invisible fixed inset-0 z-[70] grid place-items-center bg-[var(--accent)] text-[var(--on-accent)]"><span className="text-4xl font-semibold tracking-[-0.05em]">ABH</span></div>
      <div ref={dot} aria-hidden className="cursor"><div className="grid h-3 w-3 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[var(--accent)] text-[13px] font-medium text-[var(--on-accent)] opacity-90"><span ref={label} /></div></div>
    </>
  );
}
