import { LightNav } from "@/components/site/LightNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteMotion } from "@/components/site/SiteMotion";
import { HoverField } from "@/components/site/HoverField";
import { Guide } from "@/components/guide/Guide";
import { StageHost } from "@/components/stage/StageHost";


export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div id="site" data-site className="relative flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-20 focus:z-[69] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
        <LightNav />
        <main id="main" className="flex-1">{children}</main>
        <SiteFooter />
        <SiteMotion />
        <HoverField />
      </div>
      <Guide />
      <StageHost />
      
    </>
  );
}
