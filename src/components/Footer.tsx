export function Footer() {
  return (
    <footer data-story="footer" className="bg-brand text-on-brand">
      <div data-footer-copy className="gutter pb-6 pt-16 text-center">
        <p className="heading text-3xl sm:text-4xl">Discover. Copy. <span className="italic-accent text-decor">Create.</span></p>
        <p className="mt-3 text-sm text-on-brand-muted">The creative developer&apos;s vault.</p>
      </div>
      <div data-footer-logo className="flex justify-center px-4 pb-4 pt-10 sm:pt-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/valt-wordmark.webp" alt="VALT" width={680} height={180} className="h-auto w-[min(92vw,1100px)]" />
      </div>
      <div className="gutter border-t border-on-brand/15 py-5 text-center text-xs text-on-brand-muted">© 2026 VALT · Private library</div>
    </footer>
  );
}
