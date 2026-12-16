import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, CheckCircle2, Flame, Repeat, Target, Zap } from "lucide-react";
import { StaggerGroup, StaggerItem } from "@/components/layout/stagger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/ui/state";
import { SpeakButton } from "@/components/vocabulary/speak-button";
import { Furigana } from "@/components/vocabulary/furigana";
import { getAchievements, getActivity } from "@/features/gamification/queries";
import { getPath } from "@/features/learning/queries";
import { levelFromXp } from "@/lib/learning/level";
import { requireUser } from "@/lib/auth/session";
import { nextAvailable } from "@/lib/learning/path";
import { todayIn } from "@/lib/utils/date";
import type { Vocabulary } from "@/types/db";

export const metadata: Metadata = { title: "Dashboard" };

function encouragement(percent: number, streak: number) {
  if (percent >= 100) return "Target hari ini tercapai. Luar biasa, お疲れ様でした！";
  if (percent >= 50) return "Sudah separuh jalan. Sedikit lagi!";
  if (streak > 0) return `Streak ${streak} hari. Jaga api belajarmu tetap menyala.`;
  return "Mulai dengan satu pelajaran kecil hari ini.";
}

export default async function DashboardPage() {
  const { supabase, user, profile } = await requireUser();
  const today = todayIn(profile.timezone);
  const dayNumber = Math.floor(new Date(`${today}T00:00:00Z`).getTime() / 86_400_000);

  const [path, activity, achievements, due, vocabCount, recent] = await Promise.all([
    getPath(supabase, user.id),
    getActivity(supabase, user.id, today),
    getAchievements(supabase, user.id),
    supabase.from("review_schedules").select("id", { count: "exact", head: true }).eq("user_id", user.id).lte("due_date", today),
    supabase.from("vocabulary").select("id", { count: "exact", head: true }),
    supabase.from("lesson_attempts").select("id,finished_at,correct_exercises,total_exercises,lessons(title,slug,courses(slug))")
      .eq("user_id", user.id).not("finished_at", "is", null).order("finished_at", { ascending: false }).limit(5),
  ]);

  const total = Math.max(1, vocabCount.count ?? 1);
  const offset = (dayNumber * 3) % total;
  const { data: daily } = await supabase.from("vocabulary").select("id,word,reading,romaji,meaning_id,meaning_en,example_ja,example_id").order("id").range(offset, offset + 2);

  const todayRow = activity.find((a) => a.activity_date === today);
  const minutes = Math.floor((todayRow?.seconds ?? 0) / 60);
  const xpLevel = levelFromXp(profile.total_xp);
  const goalPercent = Math.min(100, Math.round((minutes / profile.daily_goal_minutes) * 100));
  const lessonsTotal = path.reduce((s, c) => s + c.total, 0);
  const lessonsDone = path.reduce((s, c) => s + c.completed, 0);
  const overall = lessonsTotal ? Math.round((lessonsDone / lessonsTotal) * 100) : 0;
  const lastAttemptCourse = (recent.data as unknown as { lessons: { courses: { slug: string } } }[] | null)?.[0]?.lessons?.courses?.slug;
  const courseWithContent = path.filter((c) => c.total > 0);
  const next = nextAvailable(courseWithContent, courseWithContent.find((c) => c.slug === lastAttemptCourse)?.id);
  const nextCourse = next ? path.find((c) => c.id === next.course_id) : null;
  const recommended = courseWithContent.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons.filter((l) => l.status === "available").slice(0, 1).map((l) => ({ l, c })))).filter(({ l }) => l.id !== next?.id).slice(0, 3);

  return (
    <div className="space-y-8">
      <PageHeader title={`こんにちは、${profile.display_name}`} description={encouragement(goalPercent, profile.current_streak)} />

      <section aria-label="Ringkasan"><StaggerGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Flame, label: "Streak harian", value: `${profile.current_streak} hari` },
          { icon: Zap, label: xpLevel.max ? `Level maksimum · ${profile.total_xp.toLocaleString("id-ID")} XP` : `${xpLevel.remaining.toLocaleString("id-ID")} XP lagi ke Level ${xpLevel.level + 1} · total ${profile.total_xp.toLocaleString("id-ID")} XP`, value: `Level ${xpLevel.level}`, bar: xpLevel.pct },
          { icon: CheckCircle2, label: "Pelajaran selesai", value: `${lessonsDone} / ${lessonsTotal}` },
          { icon: Award, label: "Level kemahiran", value: profile.proficiency_level === "beginner" ? "Pemula" : `JLPT ${profile.proficiency_level}` },
        ].map(({ icon: Icon, label, value, bar }: { icon: typeof Flame; label: string; value: string; bar?: number }) => (
          <StaggerItem key={label}><Card className="h-full p-5">
            <Icon className="mb-2 size-5 text-brand" aria-hidden="true" />
            <p className="text-2xl font-extrabold">{value}</p>
            {bar != null ? <Progress value={bar} className="my-2 h-2" aria-label={`Progres ke level berikutnya: ${bar}%`} /> : null}
            <p className="text-sm text-muted-foreground">{label}</p>
          </Card></StaggerItem>
        ))}
      </StaggerGroup></section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Lanjutkan belajar</CardTitle><CardDescription>{nextCourse ? nextCourse.title : "Belum ada pelajaran"}</CardDescription></CardHeader>
          <CardContent>
            {next && nextCourse ? (
              <div className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1"><p className="text-xl font-bold">{next.title}</p><p className="text-sm text-muted-foreground">{next.summary}</p></div>
                <Button asChild size="lg"><Link href={`/learn/${nextCourse.slug}/${next.slug}`}>Mulai · +{next.xp_reward} XP</Link></Button>
              </div>
            ) : (
              <p className="text-muted-foreground">Semua pelajaran yang tersedia sudah kamu selesaikan. Hebat! Materi baru akan ditambahkan.</p>
            )}
            <div className="mt-5"><div className="mb-1 flex justify-between text-sm"><span>Progres keseluruhan</span><span className="font-semibold">{overall}%</span></div><Progress value={overall} aria-label="Progres keseluruhan" /></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Target className="size-5 text-brand" aria-hidden="true" />Target harian</CardTitle><CardDescription>{minutes} dari {profile.daily_goal_minutes} menit</CardDescription></CardHeader>
          <CardContent>
            <Progress value={goalPercent} aria-label="Target harian" />
            <p className="mt-3 text-sm text-muted-foreground">{encouragement(goalPercent, profile.current_streak)}</p>
            <Button asChild variant="outline" size="sm" className="mt-4"><Link href="/settings">Ubah target</Link></Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><BookOpen className="size-5 text-brand" aria-hidden="true" />Kosakata hari ini</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {((daily ?? []) as Vocabulary[]).map((v) => (
              <div key={v.id} className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xl font-bold"><Furigana word={v.word} reading={v.reading} /></p>
                  <p className="text-sm text-muted-foreground">{v.romaji} · {v.meaning_id}</p>
                </div>
                <SpeakButton text={v.reading} label={`Ucapkan ${v.reading}`} />
              </div>
            ))}
            {!daily?.length ? <p className="text-sm text-muted-foreground">Kosakata belum tersedia.</p> : null}
            <Button asChild variant="outline" size="sm"><Link href="/vocabulary">Lihat semua kosakata</Link></Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Repeat className="size-5 text-brand" aria-hidden="true" />Review hari ini</CardTitle></CardHeader>
          <CardContent>
            <p className="text-3xl font-extrabold">{due.count ?? 0} <span className="text-base font-semibold text-muted-foreground">kartu</span></p>
            <p className="mt-1 text-sm text-muted-foreground">{(due.count ?? 0) > 0 ? "Ulangi sekarang agar tidak terlupa." : "Tidak ada kartu jatuh tempo. Tambahkan kata dari halaman Kosakata."}</p>
            <Button asChild className="mt-4" size="sm" disabled={!due.count}><Link href="/review">Mulai review</Link></Button>
          </CardContent>
        </Card>
      </div>

      {recommended.length ? (
        <section aria-labelledby="rec">
          <h2 id="rec" className="mb-3 text-xl font-bold">Rekomendasi pelajaran</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {recommended.map(({ l, c }) => (
              <Link key={l.id} href={`/learn/${c.slug}/${l.slug}`} className="lift rounded-2xl border bg-card p-4">
                <Badge variant="sakura">{c.title}</Badge>
                <p className="mt-2 font-bold">{l.title}</p>
                <p className="text-sm text-muted-foreground">+{l.xp_reward} XP</p>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="recent">
          <h2 id="recent" className="mb-3 text-xl font-bold">Aktivitas terbaru</h2>
          {recent.data?.length ? (
            <ul className="space-y-2">
              {(recent.data as unknown as { id: string; finished_at: string; correct_exercises: number; total_exercises: number; lessons: { title: string } }[]).map((a) => (
                <li key={a.id} className="flex items-center justify-between rounded-2xl border bg-card px-4 py-3 text-sm">
                  <span className="font-semibold">{a.lessons.title}</span>
                  <span className="text-muted-foreground">{a.correct_exercises}/{a.total_exercises} benar</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">Belum ada aktivitas. Selesaikan pelajaran pertamamu!</p>}
        </section>
        <section aria-labelledby="ach">
          <h2 id="ach" className="mb-3 text-xl font-bold">Pencapaian</h2>
          <ul className="grid grid-cols-2 gap-2">
            {achievements.map((a) => (
              <li key={a.id} className={`rounded-2xl border p-3 text-sm ${a.unlockedAt ? "bg-sakura text-sakura-foreground" : "bg-card opacity-60"}`}>
                <p className="font-bold">{a.name}</p><p className="text-xs">{a.unlockedAt ? "Terbuka" : a.description}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
