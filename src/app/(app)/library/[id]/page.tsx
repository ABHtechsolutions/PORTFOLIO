import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CopyPromptButton } from "@/components/CopyPromptButton";

const TABS = [["overview", "Overview"], ["prompt", "Prompt"], ["code", "Code"]] as const;

export default async function ItemPage({ params, searchParams }: PageProps<"/library/[id]">) {
  const { id } = await params;
  const { tab: rawTab } = await searchParams;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const tab = TABS.some(([k]) => k === rawTab) ? (rawTab as string) : "overview";

  const supabase = await createClient();
  const { data: item } = await supabase.from("library_items")
    .select("id,title,description,item_type,status,difficulty,current_version_id,categories(name),website_references(title,source_url,attribution)")
    .eq("id", id).maybeSingle();
  if (!item) notFound();

  const vid = item.current_version_id as string | null;
  const [{ data: tpl }, { data: files }] = vid ? await Promise.all([
    supabase.from("prompt_templates").select("id,prompt_content,system_instructions,negative_instructions,target_tool").eq("version_id", vid).maybeSingle(),
    supabase.from("code_files").select("file_path,language,content").eq("version_id", vid).order("file_path"),
  ]) : [{ data: null }, { data: [] }];
  const { data: vars } = tpl ? await supabase.from("prompt_variables").select("variable_key,variable_label").eq("prompt_template_id", tpl.id).order("sort_order") : { data: [] };

  const cat = (item.categories as unknown as { name: string } | null)?.name;
  const ref = item.website_references as unknown as { title: string; source_url: string | null; attribution: string | null } | null;

  return (
    <article>
      <header className="gutter bg-page pb-0 pt-12 sm:pt-16">
        <Link href="/" className="text-sm text-muted hover:text-hover">← Back</Link>
        <p className="eyebrow mt-6">{item.item_type}{cat ? ` · ${cat}` : ""}</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
          <h1 className="heading text-4xl sm:text-6xl">{item.title}</h1>
          <CopyPromptButton itemId={item.id} className="btn btn-primary !min-h-12 !px-7" label="Copy Prompt" />
        </div>
        <nav aria-label="Item sections" className="mt-10 flex gap-1 overflow-x-auto">
          {TABS.map(([k, label]) => (
            <Link key={k} href={`/library/${id}?tab=${k}`} aria-current={tab === k ? "page" : undefined}
              className={`rounded-t-[var(--radius-sm)] px-5 py-3 text-sm font-semibold ${tab === k ? "bg-canvas text-action" : "text-muted hover:text-hover"}`}>{label}</Link>
          ))}
        </nav>
      </header>

      <div className="gutter section bg-canvas !pt-10">
        {tab === "overview" && (
          <div className="max-w-2xl space-y-6">
            <p className="text-lg">{item.description ?? <span className="text-muted">No description yet.</span>}</p>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted">Status</dt><dd className="font-semibold">{item.status}</dd></div>
              <div><dt className="text-muted">Difficulty</dt><dd className="font-semibold">{item.difficulty ?? "–"}</dd></div>
              {ref && <div className="col-span-2"><dt className="text-muted">Source</dt><dd className="font-semibold">{ref.title}{ref.attribution ? ` · ${ref.attribution}` : ""}</dd></div>}
            </dl>
            <p className="rounded-[var(--radius-md)] bg-page p-4 text-sm text-muted">Live preview, sections, assets and versions arrive in later phases.</p>
          </div>
        )}
        {tab === "prompt" && (tpl ? (
          <div className="space-y-6">
            {vars && vars.length > 0 && <p className="text-sm text-muted">Variables: {vars.map((v) => <code key={v.variable_key} className="chip mr-1">{`{{${v.variable_key}}}`}</code>)}</p>}
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-[var(--radius-lg)] bg-dark p-6 text-sm leading-relaxed text-on-brand">{tpl.prompt_content}</pre>
          </div>
        ) : <p className="text-muted">No prompt saved for this item.</p>)}
        {tab === "code" && ((files ?? []).length > 0 ? (
          <div className="space-y-6">
            {(files ?? []).map((f) => (
              <figure key={f.file_path}>
                <figcaption className="mb-2 font-mono text-sm text-muted">{f.file_path}</figcaption>
                <pre className="overflow-x-auto rounded-[var(--radius-lg)] bg-dark p-6 text-sm text-on-brand"><code>{f.content}</code></pre>
              </figure>
            ))}
          </div>
        ) : <p className="text-muted">No code files saved for this item.</p>)}
      </div>
    </article>
  );
}
