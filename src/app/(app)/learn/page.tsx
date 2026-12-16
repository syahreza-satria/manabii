import type { Metadata } from "next";
import Link from "next/link";
import { StaggerGroup, StaggerItem } from "@/components/layout/stagger";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/ui/state";
import { getPath } from "@/features/learning/queries";
import { requireUser } from "@/lib/auth/session";
import type { PathCourse } from "@/lib/learning/path";

export const metadata: Metadata = { title: "Jalur belajar" };

const SECTIONS: { kind: PathCourse["kind"]; title: string; ja: string }[] = [
  { kind: "writing", title: "Sistem tulisan Jepang", ja: "文字" },
  { kind: "fundamentals", title: "Dasar-dasar bahasa Jepang", ja: "基本" },
  { kind: "jlpt", title: "Jalur JLPT", ja: "日本語能力試験" },
];

export default async function LearnPage() {
  const { supabase, user } = await requireUser();
  const path = await getPath(supabase, user.id);
  return (
    <div className="space-y-10">
      <PageHeader ja="学ぶ" title="Jalur belajar" description="Pilih jalurmu. Selesaikan pelajaran berurutan untuk membuka yang berikutnya." />
      {SECTIONS.map((s) => {
        const courses = path.filter((c) => c.kind === s.kind);
        if (!courses.length) return null;
        return (
          <section key={s.kind} aria-labelledby={s.kind}>
            <h2 id={s.kind} className="mb-4 flex items-baseline gap-3 text-xl font-bold">{s.title}<span lang="ja" className="font-serif-jp text-sm text-brand">{s.ja}</span></h2>
            <StaggerGroup className="grid gap-4 sm:grid-cols-2">
              {courses.map((c) => {
                const percent = c.total ? Math.round((c.completed / c.total) * 100) : 0;
                return (
                  <StaggerItem key={c.id} className="h-full">
                  <Link href={`/learn/${c.slug}`} className="lift block h-full rounded-[var(--radius-card)]">
                    <Card className="h-full p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div><h3 className="text-lg font-bold">{c.title}</h3>{c.title_ja ? <p lang="ja" className="font-serif-jp text-sm text-muted-foreground">{c.title_ja}</p> : null}</div>
                        {c.total === 0 ? <Badge variant="muted">Segera hadir</Badge> : <Badge variant={percent === 100 ? "success" : "sakura"}>{c.completed}/{c.total}</Badge>}
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>
                      {c.total > 0 ? <Progress className="mt-4" value={percent} aria-label={`Progres ${c.title}`} /> : null}
                    </Card>
                  </Link>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          </section>
        );
      })}
    </div>
  );
}
