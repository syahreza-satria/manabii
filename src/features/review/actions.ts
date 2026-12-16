"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ itemType: z.enum(["vocabulary", "kanji"]), itemId: z.string().uuid(), grade: z.number().int().min(0).max(3), seconds: z.number().min(0).max(600) });

export async function gradeReviewAction(input: z.input<typeof schema>): Promise<{ ok: true; intervalDays: number; xp: number; streak: number | null; totalXp: number | null } | { ok: false; error: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Data tidak valid." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("grade_review", { p_item_type: parsed.data.itemType, p_item_id: parsed.data.itemId, p_grade: parsed.data.grade, p_seconds: Math.round(parsed.data.seconds) });
  if (error) return { ok: false, error: "Gagal menyimpan penilaian." };
  const r = data as { interval_days: number; xp: number };
  const { data: { user } } = await supabase.auth.getUser();
  const { data: prof } = user ? await supabase.from("profiles").select("current_streak,total_xp").eq("id", user.id).maybeSingle() : { data: null };
  return { ok: true, intervalDays: r.interval_days, xp: r.xp, streak: (prof as { current_streak: number } | null)?.current_streak ?? null, totalXp: (prof as { total_xp: number } | null)?.total_xp ?? null };
}

export async function finishReviewAction() {
  revalidatePath("/", "layout");
}
