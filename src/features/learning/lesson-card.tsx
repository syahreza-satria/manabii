import Link from "next/link";
import { CheckCircle2, Lock, Play, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import type { PathLesson } from "@/lib/learning/path";

export function LessonRow({ lesson, courseSlug }: { lesson: PathLesson; courseSlug: string }) {
  const locked = lesson.status === "locked";
  const inner = (
    <>
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-full",
        lesson.status === "completed" && "bg-success text-success-foreground",
        lesson.status === "available" && "bg-primary text-primary-foreground",
        locked && "bg-muted text-muted-foreground")}>
        {lesson.status === "completed" ? <CheckCircle2 className="size-5" aria-hidden="true" /> : locked ? <Lock className="size-5" aria-hidden="true" /> : lesson.kind === "mock_exam" ? <Timer className="size-5" aria-hidden="true" /> : <Play className="size-5" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{lesson.title}</span>
        <span className="block truncate text-sm text-muted-foreground">{lesson.summary}</span>
      </span>
      {lesson.kind === "mock_exam" ? <Badge variant="sakura">Ujian</Badge> : null}
      <span className="shrink-0 text-xs font-semibold">
        {lesson.status === "completed" ? <span className="text-muted-foreground">{lesson.bestAccuracy !== null ? `${Math.round(lesson.bestAccuracy)}%` : "Selesai"}</span> : locked ? <span className="sr-only">Terkunci</span> : <span className="text-primary">+{lesson.xp_reward} XP</span>}
      </span>
    </>
  );
  const base = "flex items-center gap-4 rounded-2xl border p-3 transition-colors";
  return locked ? (
    <div className={cn(base, "opacity-60")} aria-disabled="true">{inner}</div>
  ) : (
    <Link href={`/learn/${courseSlug}/${lesson.slug}`} className={cn(base, "hover:border-primary hover:bg-muted/60")}>{inner}</Link>
  );
}
