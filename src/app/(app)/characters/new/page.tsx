import { PersonReview } from "@/components/people/PersonReview";

export const metadata = { title: "New character", description: "Internal review of the new characters.", robots: { index: false, follow: false } };

export default function NewCharacter() {
  return <section className="px-6 py-8"><div className="mx-auto max-w-[1040px]"><h1 className="sr-only">New character review</h1><PersonReview /></div></section>;
}
