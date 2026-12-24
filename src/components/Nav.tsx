import Link from "next/link";

export function Nav() {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex justify-center pt-[14px]">
      <Link href="/" className="pointer-events-auto mt-4 inline-flex shrink-0 items-center rounded-full bg-[#10183F] px-5 py-1.5" aria-label="VALT home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/valt-wordmark.webp" alt="VALT" width={680} height={180} className="h-10 w-auto max-w-none shrink-0 sm:h-11" />
      </Link>
    </header>
  );
}
