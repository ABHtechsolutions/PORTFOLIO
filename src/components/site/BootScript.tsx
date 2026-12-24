"use client";
import { BOOT } from "@/lib/boot";

/**
 * The start-up script has to run from the HTML, before first paint. When React rebuilds the page in the browser (the 404 page does this),
 * the script has already run, so there it is plain data and not a script that React would never execute.
 */
export function BootScript() {
  return <script suppressHydrationWarning type={typeof window === "undefined" ? undefined : "text/plain"} dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
