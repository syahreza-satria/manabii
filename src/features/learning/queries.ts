import type { SupabaseClient } from "@supabase/supabase-js";
import { annotateCourse, type CourseTree, type PathCourse, type ProgressRow } from "@/lib/learning/path";

const TREE_SELECT =
  "id,slug,title,title_ja,description,kind,position," +
  "chapters(id,title,position,units(id,title,position,lessons(id,unit_id,course_id,slug,title,summary,objectives,kind,xp_reward,time_limit_seconds,position)))";

export async function getProgress(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("user_lesson_progress").select("lesson_id,completed_at,best_accuracy,attempts").eq("user_id", userId);
  if (error) throw new Error(error.message);
  return new Map((data as ProgressRow[]).map((r) => [r.lesson_id, r]));
}

/** Seluruh kursus terbit beserta status tiap pelajaran untuk pengguna ini. */
export async function getPath(supabase: SupabaseClient, userId: string): Promise<PathCourse[]> {
  const [{ data, error }, progress] = await Promise.all([
    supabase.from("courses").select(TREE_SELECT).order("position"),
    getProgress(supabase, userId),
  ]);
  if (error) throw new Error(error.message);
  return (data as unknown as CourseTree[]).map((c) => annotateCourse(c, progress));
}
