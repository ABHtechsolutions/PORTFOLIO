import { PageHero } from "@/components/site/PageHero";
import { WorkGallery } from "@/components/site/WorkGallery";

export const metadata = { title: "Work", description: "Concept designs by ABH Tech Solutions LLP: a clothing brand, a restaurant, a college and a startup, each built around one idea." };

export default function Work() {
  return (
    <>
      <PageHero eyebrow="Work" title="One business, one idea." lead="Concept designs we made to show our thinking. They are not client work. Real client projects will appear here." />
      <WorkGallery />
    </>
  );
}
