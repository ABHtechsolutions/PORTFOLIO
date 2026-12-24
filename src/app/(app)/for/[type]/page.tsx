import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AUDIENCES, getAudience } from "@/data/audiences";
import { HomeContent } from "@/components/site/HomeContent";

/** Shareable link for each visitor type, for example /for/restaurant. */
export const dynamicParams = false;
export const generateStaticParams = () => AUDIENCES.map((a) => ({ type: a.id }));
export async function generateMetadata({ params }: PageProps<"/for/[type]">): Promise<Metadata> {
  const a = getAudience((await params).type);
  return a ? { title: `Websites for ${a.plural}`, description: a.lead } : {};
}
export default async function ForAudience({ params }: PageProps<"/for/[type]">) {
  const a = getAudience((await params).type);
  if (!a) notFound();
  return <HomeContent audience={a.id} />;
}
