import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Progress } from "@/components/ui/progress";
import { EmptyState, PageHeader } from "@/components/ui/state";
import { LessonRow } from "@/features/learning/lesson-card";
import { getPath } from "@/features/learning/queries";
import { requireUser } from "@/lib/auth/session";

export async function generateMetadata({ params }: { params: Promise<{ courseSlug: string }> }): Promise<Metadata> {
  const { courseSlug } = await params;
  return { title: courseSlug.toUpperCase().replace("-", " ") };
}

export default async function CoursePage({ params }: { params: Promise<{ courseSlug: string }> }) {
  const { courseSlug } = await params;
  const { supabase, user } = await requireUser();
  const course = (await getPath(supabase, user.id)).find((c) => c.slug === courseSlug);
  if (!course) notFound();
  const percent = course.total ? Math.round((course.completed / course.total) * 100) : 0;
  return (
    <div className="space-y-8">
      <p><Link href="/learn" className="text-sm font-semibold text-primary hover:underline">← Semua jalur</Link></p>
      <PageHeader ja={course.title_ja ?? undefined} title={course.title} description={course.description} />
      {course.total === 0 ? (
        <EmptyState title="Materi segera hadir" description="Jalur ini sedang disiapkan. Sementara itu, lanjutkan dengan jalur lain." action={<Link className="font-semibold text-primary hover:underline" href="/learn">Lihat jalur lain</Link>} />
      ) : (
        <>
          <div><div className="mb-1 flex justify-between text-sm"><span>{course.completed} dari {course.total} pelajaran selesai</span><span className="font-semibold">{percent}%</span></div><Progress value={percent} aria-label="Progres jalur" /></div>
          {course.chapters.map((ch) => (
            <section key={ch.id} aria-labelledby={ch.id}>
              <h2 id={ch.id} className="mb-3 text-lg font-bold">{ch.title} <span className="text-sm font-normal text-muted-foreground">({ch.completed}/{ch.lessons.length})</span></h2>
              <div className="space-y-2">{ch.lessons.map((l) => <LessonRow key={l.id} lesson={l} courseSlug={course.slug} />)}</div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
