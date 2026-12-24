import type { Metadata } from "next";
import { Manrope, Inter, Instrument_Serif, JetBrains_Mono, Caveat_Brush, Bebas_Neue, Archivo } from "next/font/google";
import { BootScript } from "@/components/site/BootScript";
import { ACCENT_CSS } from "@/lib/accent";
import "./globals.css";

const manrope = Manrope({ preload: false, variable: "--font-manrope", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const instrument = Instrument_Serif({ preload: false, variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const script = Caveat_Brush({ preload: false, variable: "--font-script", subsets: ["latin"], weight: "400" });
const bebas = Bebas_Neue({ preload: false, variable: "--font-bebas", subsets: ["latin"], weight: "400" });
/** The big words: extra bold and wide. */
const wide = Archivo({ variable: "--font-wide", subsets: ["latin"], axes: ["wdth"] });
const jetbrains = JetBrains_Mono({ preload: false, variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "ABH Tech Solutions", template: "%s | ABH Tech Solutions" },
  description: "ABH Tech Solutions LLP designs and develops concept-based websites.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${manrope.variable} ${inter.variable} ${instrument.variable} ${jetbrains.variable} ${script.variable} ${bebas.variable} ${wide.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col"><style dangerouslySetInnerHTML={{ __html: ACCENT_CSS }} /><BootScript />{children}</body>
    </html>
  );
}
