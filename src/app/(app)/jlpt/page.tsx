import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Headphones, ListChecks, PenLine, ScrollText, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { EmptyState, PageHeader } from "@/components/ui/state";
import { getPath } from "@/features/learning/queries";
import { requireUser } from "@/lib/auth/session";
import { formatDuration } from "@/lib/utils/date";

export const metadata: Metadata = { title: "Persiapan JLPT" };

const N5_SECTIONS = [
  { icon: BookOpen, title: "Kosakata", text: "22 tema kosakata N5.", href: "/learn/jlpt-n5" },
  { icon: ListChecks, title: "Tata bahasa", text: "Latihan pola N5.", href: "/learn/jlpt-n5" },
  { icon: PenLine, title: "Kanji", text: "95 kanji dasar.", href: "/learn/basic-kanji" },
  { icon: ScrollText, title: "Membaca", text: "Teks pendek N5.", href: "/learn/jlpt-n5/reading-basics" },
  { icon: Headphones, title: "Mendengar", text: "Latihan mendengar kata.", href: "/learn/jlpt-n5/listening-basics" },
  { icon: Timer, title: "Ujian tiruan", text: "20 soal, 20 menit.", href: "/learn/jlpt-n5/mock-exam-1" },
];

export default async function JlptPage() {
  const { supabase, user } = await requireUser();
  const [path, attempts] = await Promise.all([
    getPath(supabase, user.id),
    supabase.from("lesson_attempts").select("id,finished_at,correct_exercises,total_exercises,seconds_spent,lessons!inner(title,kind)")
      .eq("user_id", user.id).eq("lessons.kind", "mock_exam").not("finished_at", "is", null).order("finished_at", { ascending: false }).limit(10),
  ]);
  const jlpt = path.filter((c) => c.kind === "jlpt");
  const exams = (attempts.data ?? []) as unknown as { id: string; finished_at: string; correct_exercises: number; total_exercises: number; seconds_spent: number; lessons: { title: string } }[];
  const best = exams.reduce((m, e) => Math.max(m, Math.round((100 * e.correct_exercises) / e.total_exercises)), 0);

  return (
    <div className="space-y-10">
      <PageHeader ja="日本語能力試験" title="Persiapan JLPT" description="Jalur N5 sampai N1. Saat ini hanya N5 yang memiliki materi; N4–N1 ditandai “Segera hadir”." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {jlpt.map((c) => (
          <Link key={c.id} href={`/learn/${c.slug}`}>
            <Card className="h-full p-4 transition-colors hover:border-primary">
              <p className="text-2xl font-extrabold">{c.slug.replace("jlpt-", "").toUpperCase()}</p>
              {c.total ? <><Progress className="mt-3" value={(c.completed / c.total) * 100} aria-label={`Progres ${c.title}`} /><p className="mt-1 text-xs text-muted-foreground">{c.completed}/{c.total} pelajaran</p></> : <Badge className="mt-3" variant="muted">Segera hadir</Badge>}
            </Card>
          </Link>
        ))}
      </div>

      <section aria-labelledby="n5">
        <h2 id="n5" className="mb-4 text-xl font-bold">Latihan N5 per bagian</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {N5_SECTIONS.map(({ icon: Icon, title, text, href }) => (
            <li key={title}><Link href={href}><Card className="flex h-full items-start gap-3 p-4 transition-colors hover:border-primary"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sakura text-sakura-foreground"><Icon className="size-5" aria-hidden="true" /></span><div><p className="font-bold">{title}</p><p className="text-sm text-muted-foreground">{text}</p></div></Card></Link></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="res">
        <h2 id="res" className="mb-4 text-xl font-bold">Hasil ujian tiruan</h2>
        {exams.length ? (
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Riwayat ujian tiruan</caption>
              <thead><tr className="border-b text-left text-muted-foreground"><th className="p-3">Tanggal</th><th className="p-3">Ujian</th><th className="p-3">Skor</th><th className="p-3">Akurasi</th><th className="p-3">Waktu</th></tr></thead>
              <tbody>{exams.map((e) => <tr key={e.id} className="border-b last:border-0"><td className="p-3">{new Date(e.finished_at).toLocaleDateString("id-ID")}</td><td className="p-3">{e.lessons.title}</td><td className="p-3">{e.correct_exercises}/{e.total_exercises}</td><td className="p-3 font-semibold">{Math.round((100 * e.correct_exercises) / e.total_exercises)}%</td><td className="p-3">{formatDuration(e.seconds_spent)}</td></tr>)}</tbody>
            </table>
            <p className="p-3 text-xs text-muted-foreground">Akurasi terbaik: {best}%. Skor ini perkiraan latihan, bukan skor JLPT resmi.</p>
          </Card>
        ) : <EmptyState title="Belum ada hasil ujian" description="Kerjakan ujian tiruan N5 untuk melihat analitik performamu di sini." />}
      </section>
    </div>
  );
}
