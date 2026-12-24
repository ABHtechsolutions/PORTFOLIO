import { CharacterReview } from "@/components/characters/CharacterReview";

export const metadata = { title: "Character review", description: "Internal review of the ABH character designs.", robots: { index: false, follow: false } };

export default function Characters() {
  return <section className="px-6 py-10"><div className="mx-auto max-w-[1040px]"><h1 className="sr-only">Character review</h1><CharacterReview /></div></section>;
}
