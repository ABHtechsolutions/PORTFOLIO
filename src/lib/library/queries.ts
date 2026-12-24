import { createClient } from "@/lib/supabase/server";

export type CardItem = {
  id: string; title: string; item_type: string; is_favourite: boolean;
  category: string | null; tags: string[]; description: string | null;
};

type Row = {
  id: string; title: string; item_type: string; is_favourite: boolean; description: string | null;
  categories: { name: string } | null;
  item_tags: { tags: { name: string } | null }[];
};

const SELECT = "id,title,item_type,is_favourite,description,categories(name),item_tags(tags(name))";
const toCard = (r: Row): CardItem => ({
  id: r.id, title: r.title, item_type: r.item_type, is_favourite: r.is_favourite, description: r.description,
  category: r.categories?.name ?? null,
  tags: r.item_tags.map((t) => t.tags?.name).filter((n): n is string => Boolean(n)).slice(0, 4),
});

export async function listItems(opts: { types?: string[]; categorySlugs?: string[]; favouritesFirst?: boolean; limit?: number }): Promise<CardItem[]> {
  const supabase = await createClient();
  const select = opts.categorySlugs ? SELECT.replace("categories(", "categories!inner(").replace("categories!inner(name)", "categories!inner(name,slug)") : SELECT;
  let q = supabase.from("library_items").select(select).neq("status", "archived");
  if (opts.types) q = q.in("item_type", opts.types);
  if (opts.categorySlugs) q = q.in("categories.slug", opts.categorySlugs);
  if (opts.favouritesFirst) q = q.order("is_favourite", { ascending: false });
  const { data, error } = await q.order("created_at", { ascending: false }).limit(opts.limit ?? 12);
  if (error || !data) return [];
  return (data as unknown as Row[]).map(toCard);
}

export async function listCollections() {
  const supabase = await createClient();
  const { data } = await supabase.from("collections").select("id,name,description,collection_items(count)").order("updated_at", { ascending: false }).limit(6);
  return (data ?? []).map((c) => ({ id: c.id as string, name: c.name as string, description: c.description as string | null,
    count: ((c.collection_items as { count: number }[])[0]?.count ?? 0) }));
}

export async function countRows(table: string, filter?: (q: any) => any) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const supabase = await createClient();
  let q = supabase.from(table).select("id", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count, error } = await q;
  return error ? null : (count ?? 0);
}
