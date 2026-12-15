import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/state";
import { BarCard, HBarCard, LineCard } from "@/features/statistics/charts";
import { getActivity, getAchievements } from "@/features/gamification/queries";
import { requireUser } from "@/lib/auth/session";
import { addDays, formatDuration, todayIn } from "@/lib/utils/date";

export const metadata: Metadata = { title: "Statistik" };

const pct = (c: number, t: number) => (t ? Math.round((100 * c) / t) : 0);

export default async function StatisticsPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { periode } = await searchParams;
  const monthly = periode === "bulanan";
  const { supabase, user, profile } = await requireUser();
  const today = todayIn(profile.timezone);
  const activity = await getActivity(supabase, user.id, addDays(today, -365));
  const [attempts, vocabLearned, mastered, achievements] = await Promise.all([
    supabase.from("lesson_attempts").select("correct_exercises,total_exercises,lessons(courses(title))").eq("user_id", user.id).not("finished_at", "is", null),
    supabase.from("user_vocabulary_progress").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("review_schedules").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("item_type", "vocabulary").gte("interval_days", 21),
    getAchievements(supabase, user.id),
  ]);

  const byDate = new Map(activity.map((a) => [a.activity_date, a]));
  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29));
  const dailyXp = days.map((d) => ({ label: d.slice(5), value: byDate.get(d)?.xp ?? 0 }));
  const accuracy = activity.slice(-30).filter((a) => a.exercises_total > 0).map((a) => ({ label: a.activity_date.slice(5), value: pct(a.exercises_correct, a.exercises_total) }));

  const buckets = monthly
    ? Array.from({ length: 6 }, (_, i) => { const d = new Date(`${today}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - (5 - i)); return d.toISOString().slice(0, 7); })
    : Array.from({ length: 8 }, (_, i) => addDays(today, -7 * (7 - i)));
  const progress = buckets.map((b, i) => {
    const inBucket = monthly ? activity.filter((a) => a.activity_date.startsWith(b)) : activity.filter((a) => a.activity_date > addDays(b, -7) && a.activity_date <= b);
    return { label: monthly ? b.slice(2) : `M${i + 1}`, value: inBucket.reduce((s, a) => s + a.xp, 0) };
  });

  const perCourse = new Map<string, { c: number; t: number }>();
  for (const a of (attempts.data ?? []) as unknown as { correct_exercises: number; total_exercises: number; lessons: { courses: { title: string } } }[]) {
    const k = a.lessons.courses.title;
    const cur = perCourse.get(k) ?? { c: 0, t: 0 };
    perCourse.set(k, { c: cur.c + a.correct_exercises, t: cur.t + a.total_exercises });
  }
  const category = [...perCourse].map(([label, v]) => ({ label, value: pct(v.c, v.t) }));

  const totalSeconds = activity.reduce((s, a) => s + a.seconds, 0);
  const lessonsDone = activity.reduce((s, a) => s + a.lessons_completed, 0);
  const activeDays = new Set(activity.filter((a) => a.xp > 0 || a.seconds > 0 || a.reviews > 0).map((a) => a.activity_date));
  const heat = Array.from({ length: 84 }, (_, i) => addDays(today, i - 83));
  const totals = [
    ["Total waktu belajar", formatDuration(totalSeconds)], ["Total XP", profile.total_xp.toLocaleString("id-ID")], ["Pelajaran selesai", String(lessonsDone)],
    ["Kosakata dipelajari", String(vocabLearned.count ?? 0)], ["Kosakata dikuasai (review ≥21 hari)", String(mastered.count ?? 0)], ["Streak terpanjang", `${profile.longest_streak} hari`],
  ];

  return (
    <div className="space-y-8">
      <PageHeader ja="統計" title="Statistik belajar" description="Data dihitung dari aktivitasmu sendiri (365 hari terakhir).">
        <Link className="text-sm font-semibold text-primary hover:underline" href="/leaderboard">Papan peringkat →</Link>
      </PageHeader>
      {activity.length === 0 ? (
        <EmptyState title="Belum ada data" description="Selesaikan satu pelajaran untuk melihat statistikmu." action={<Link className="font-semibold text-primary underline" href="/learn">Mulai belajar</Link>} />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">{totals.map(([k, v]) => <Card key={k} className="p-4"><dd className="text-2xl font-extrabold">{v}</dd><dt className="text-xs text-muted-foreground">{k}</dt></Card>)}</dl>
          <div className="grid gap-4 lg:grid-cols-2">
            <BarCard title="XP harian (30 hari)" data={dailyXp} unit="XP" />
            <LineCard title="Tren akurasi" data={accuracy} />
            <div className="space-y-2">
              <div className="flex gap-2 text-sm font-semibold"><Link className={`rounded-full px-3 py-1 ${!monthly ? "bg-primary text-primary-foreground" : "bg-muted"}`} href="/statistics">Mingguan</Link><Link className={`rounded-full px-3 py-1 ${monthly ? "bg-primary text-primary-foreground" : "bg-muted"}`} href="/statistics?periode=bulanan">Bulanan</Link></div>
              <BarCard title={monthly ? "XP per bulan" : "XP per minggu (8 minggu)"} data={progress} unit="XP" color="#C94545" />
            </div>
            <HBarCard title="Akurasi per kategori" data={category} />
          </div>
          <section aria-labelledby="streak">
            <h2 id="streak" className="mb-3 text-xl font-bold">Riwayat streak (12 minggu)</h2>
            <ul className="flex flex-wrap gap-1" aria-label="Hari aktif">
              {heat.map((d) => <li key={d} title={d} className={`size-4 rounded-sm ${activeDays.has(d) ? "bg-primary" : "bg-muted"}`}><span className="sr-only">{d}: {activeDays.has(d) ? "belajar" : "tidak belajar"}</span></li>)}
            </ul>
            <p className="mt-2 text-sm text-muted-foreground">{activeDays.size} hari aktif · streak saat ini {profile.current_streak} · terpanjang {profile.longest_streak}</p>
          </section>
          <section aria-labelledby="ach"><h2 id="ach" className="mb-3 text-xl font-bold">Pencapaian</h2>
            <ul className="grid gap-2 sm:grid-cols-3">{achievements.map((a) => <li key={a.id} className={`rounded-2xl border p-3 text-sm ${a.unlockedAt ? "bg-sakura text-sakura-foreground" : "bg-card opacity-60"}`}><p className="font-bold">{a.name}</p><p className="text-xs">{a.description}</p></li>)}</ul>
          </section>
        </>
      )}
    </div>
  );
}
