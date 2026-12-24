import { notFound } from "next/navigation";
import Link from "next/link";
import { PLANNED } from "@/lib/nav";

export default async function PlannedPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  const info = PLANNED[section];
  if (!info) notFound();
  return (
    <section className="gutter bg-page py-20 sm:py-28">
      <p className="eyebrow">Not built yet · planned for Phase {info.phase}</p>
      <h1 className="heading mt-4 text-5xl sm:text-7xl">{info.title}</h1>
      <p className="mt-6 max-w-xl text-lg text-muted">{info.what}</p>
      <Link href="/" className="btn btn-primary mt-10">Back to home</Link>
    </section>
  );
}
