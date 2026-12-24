"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export async function setFavourite(id: string, value: boolean) {
  if (!z.string().uuid().safeParse(id).success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("library_items").update({ is_favourite: value }).eq("id", id); // RLS scopes to owner
  if (error) return { ok: false };
  revalidatePath("/");
  return { ok: true };
}
