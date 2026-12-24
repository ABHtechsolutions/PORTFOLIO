import Link from "next/link";
import { Button } from "./Button";
import { LostFigure } from "./LostFigure";

/** 404 content, shared by the root and the site's own not-found files. */
export function LostPage() {
  return (
    <div data-no-guide className="px-6 pb-20 pt-6 text-center">
      <LostFigure />
      <h1 className="mt-4 text-[clamp(2.6rem,7vw,5.5rem)] font-medium leading-none tracking-[-0.04em] text-[#111111]">This page wandered off.</h1>
      <p className="mx-auto mt-5 max-w-[400px] text-[var(--quiet)]">Error 404. The link may be old or mistyped. Try one of these instead.</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3"><Button href="/">Go home</Button><Button href="/services" variant="outline">Services</Button><Link href="/contact" className="inline-flex items-center px-4 font-medium text-[var(--accent-text)] hover:underline">Contact us</Link></div>
    </div>
  );
}
