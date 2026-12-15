import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import type { PlayerExercise } from "@/components/exercises/types";
import { getPath } from "@/features/learning/queries";
import { LessonPlayer } from "@/features/learning/lesson-player";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pelajaran", robots: { index: false } };

export default async function LessonPage({ params }: { params: Promise<{ courseSlug: string; lessonSlug: string }> }) {
  const { courseSlug, lessonSlug } = await params;
  const { supabase, user } = await requireUser();
  const course = (await getPath(supabase, user.id)).find((c) => c.slug === courseSlug);
  const lesson = course?.chapters.flatMap((c) => c.lessons).find((l) => l.slug === lessonSlug);
  if (!course || !lesson) notFound();
  if (lesson.status === "locked") redirect(`/learn/${course.slug}`);

  const { data, error } = await supabase.rpc("get_lesson_exercises", { p_lesson_id: lesson.id });
  if (error) throw new Error("Soal tidak dapat dimuat.");

  return (
    <LessonPlayer
      lesson={{ id: lesson.id, title: lesson.title, summary: lesson.summary, objectives: lesson.objectives, kind: lesson.kind, xp_reward: lesson.xp_reward, time_limit_seconds: lesson.time_limit_seconds, courseSlug: course.slug, courseTitle: course.title }}
      exercises={(data ?? []) as PlayerExercise[]}
    />
  );
}
