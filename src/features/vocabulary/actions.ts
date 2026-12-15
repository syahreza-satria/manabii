"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const uuid = z.string().uuid();
type Res = { ok: boolean; error?: string };

async function ctx() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function toggleFavoriteAction(itemType: "vocabulary" | "kanji" | "grammar", itemId: string, on: boolean): Promise<Res> {
  if (!uuid.safeParse(itemId).success || !["vocabulary", "kanji", "grammar"].includes(itemType)) return { ok: false, error: "Item tidak valid." };
  const { supabase, user } = await ctx();
  if (!user) return { ok: false, error: "Silakan masuk." };
  const q = on
    ? supabase.from("user_favorites").upsert({ user_id: user.id, item_type: itemType, item_id: itemId }, { onConflict: "user_id,item_type,item_id", ignoreDuplicates: true })
    : supabase.from("user_favorites").delete().eq("user_id", user.id).eq("item_type", itemType).eq("item_id", itemId);
  const { error } = await q;
  if (error) return { ok: false, error: "Gagal menyimpan favorit." };
  revalidatePath("/vocabulary");
  return { ok: true };
}

export async function setLearnedAction(vocabularyId: string, learned: boolean): Promise<Res> {
  if (!uuid.safeParse(vocabularyId).success) return { ok: false, error: "Kata tidak valid." };
  const { supabase, user } = await ctx();
  if (!user) return { ok: false, error: "Silakan masuk." };
  const { error } = learned
    ? await supabase.from("user_vocabulary_progress").upsert({ user_id: user.id, vocabulary_id: vocabularyId }, { onConflict: "user_id,vocabulary_id", ignoreDuplicates: true })
    : await supabase.from("user_vocabulary_progress").delete().eq("user_id", user.id).eq("vocabulary_id", vocabularyId);
  if (error) return { ok: false, error: "Gagal menyimpan." };
  if (learned) await supabase.rpc("refresh_my_achievements");
  revalidatePath("/vocabulary");
  return { ok: true };
}

export async function addToReviewAction(itemType: "vocabulary" | "kanji", ids: string[]): Promise<Res & { added?: number }> {
  if (!ids.length || !ids.every((i) => uuid.safeParse(i).success)) return { ok: false, error: "Item tidak valid." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_to_review", { p_item_type: itemType, p_item_ids: ids });
  if (error) return { ok: false, error: "Gagal menambahkan ke review." };
  revalidatePath("/review");
  return { ok: true, added: data as number };
}
