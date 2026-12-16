"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { AnswerResult, LessonOutcome } from "@/types/db";

const uuid = z.string().uuid();
const answerSchema = z.object({
  option_id: z.string().uuid().optional(),
  text: z.string().max(300).optional(),
  order: z.array(z.string().max(100)).max(30).optional(),
  pairs: z.record(z.string().max(100), z.string().max(100)).optional(),
});

type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

/** Streak saat ini milik pengguna; null bila tidak terbaca (tidak memblokir alur belajar). */
async function readStreak(supabase: Awaited<ReturnType<typeof createClient>>): Promise<number | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("current_streak").eq("id", user.id).maybeSingle();
  return (data as { current_streak: number } | null)?.current_streak ?? null;
}

export async function startAttemptAction(lessonId: string): Promise<Result<{ attemptId: string; streak: number | null }>> {
  if (!uuid.safeParse(lessonId).success) return fail("Pelajaran tidak valid.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_lesson_attempt", { p_lesson_id: lessonId });
  if (error) return fail("Tidak dapat memulai pelajaran. Silakan coba lagi.");
  return { ok: true, data: { attemptId: data as string, streak: await readStreak(supabase) } };
}

export async function submitAnswerAction(attemptId: string, exerciseId: string, answer: unknown): Promise<Result<AnswerResult>> {
  const parsed = answerSchema.safeParse(answer);
  if (!uuid.safeParse(attemptId).success || !uuid.safeParse(exerciseId).success || !parsed.success) return fail("Jawaban tidak valid.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_answer", { p_attempt_id: attemptId, p_exercise_id: exerciseId, p_answer: parsed.data });
  if (error) return fail("Jawaban gagal dikirim. Periksa koneksi dan coba lagi.");
  return { ok: true, data: data as AnswerResult };
}

export async function finishAttemptAction(attemptId: string, seconds: number): Promise<Result<LessonOutcome>> {
  if (!uuid.safeParse(attemptId).success) return fail("Percobaan tidak valid.");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finish_lesson_attempt", { p_attempt_id: attemptId, p_seconds: Math.max(0, Math.min(7200, Math.round(seconds))) });
  if (error) return fail("Pelajaran gagal diselesaikan. Pastikan semua soal sudah dijawab.");
  revalidatePath("/", "layout");
  return { ok: true, data: { ...(data as LessonOutcome), streak: await readStreak(supabase) } };
}
