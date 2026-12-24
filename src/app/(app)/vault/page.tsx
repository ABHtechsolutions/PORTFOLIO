import { listItems } from "@/lib/library/queries";
import { Gallery } from "@/components/Gallery";

export const metadata = { title: "Library", description: "Private design library.", robots: { index: false, follow: false } };

export default async function Vault() {
  const all = await listItems({ favouritesFirst: true, limit: 100 });
  return <Gallery items={all} />;
}
