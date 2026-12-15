import type { Lesson } from "@/types/db";

export interface ProgressRow { lesson_id: string; completed_at: string | null; best_accuracy: number | null; attempts: number }
export type LessonStatus = "completed" | "available" | "locked";

export interface UnitNode { id: string; title: string; position: number; lessons: Lesson[] }
export interface ChapterNode { id: string; title: string; position: number; units: UnitNode[] }
export interface CourseTree {
  id: string; slug: string; title: string; title_ja: string | null; description: string;
  kind: "writing" | "fundamentals" | "jlpt"; position: number; chapters: ChapterNode[];
}

export interface PathLesson extends Lesson { status: LessonStatus; unitTitle: string; bestAccuracy: number | null }
export interface PathChapter { id: string; title: string; lessons: PathLesson[]; completed: number }
export interface PathCourse extends Omit<CourseTree, "chapters"> { chapters: PathChapter[]; total: number; completed: number }

const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

/**
 * Tandai status tiap pelajaran. Aturan: pelajaran pertama di setiap bab selalu terbuka;
 * pelajaran berikutnya terbuka bila pelajaran sebelumnya (dalam bab yang sama) sudah selesai.
 */
export function annotateCourse(course: CourseTree, progress: Map<string, ProgressRow>): PathCourse {
  let total = 0;
  let completedTotal = 0;
  const chapters = [...course.chapters].sort(byPosition).map((chapter) => {
    const flat = [...chapter.units].sort(byPosition).flatMap((unit) =>
      [...unit.lessons].sort(byPosition).map((lesson) => ({ lesson, unitTitle: unit.title })));
    let previousDone = true;
    let completed = 0;
    const lessons = flat.map(({ lesson, unitTitle }): PathLesson => {
      const p = progress.get(lesson.id);
      const done = !!p?.completed_at;
      const status: LessonStatus = done ? "completed" : previousDone ? "available" : "locked";
      previousDone = done;
      if (done) completed++;
      return { ...lesson, status, unitTitle, bestAccuracy: p?.best_accuracy ?? null };
    });
    total += lessons.length;
    completedTotal += completed;
    return { id: chapter.id, title: chapter.title, lessons, completed };
  });
  return { ...course, chapters, total, completed: completedTotal };
}

export function nextAvailable(courses: PathCourse[], preferCourseId?: string): PathLesson | null {
  const ordered = preferCourseId ? [...courses].sort((a, b) => Number(b.id === preferCourseId) - Number(a.id === preferCourseId)) : courses;
  for (const c of ordered) for (const ch of c.chapters) for (const l of ch.lessons) if (l.status === "available") return l;
  return null;
}
