import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** Returns the saved prompt text for an item's current version and records a 'copied' usage event. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "bad id" }, { status: 400 });

  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: item } = await supabase.from("library_items").select("id,current_version_id").eq("id", id).maybeSingle();
  if (!item?.current_version_id) return NextResponse.json({ error: "no prompt" }, { status: 404 });
  const { data: tpl } = await supabase.from("prompt_templates").select("prompt_content").eq("version_id", item.current_version_id).maybeSingle();
  if (!tpl) return NextResponse.json({ error: "no prompt" }, { status: 404 });

  await supabase.from("usage_events").insert({ owner_id: user.user.id, library_item_id: id, event_type: "copied" });
  return NextResponse.json({ text: tpl.prompt_content });
}
