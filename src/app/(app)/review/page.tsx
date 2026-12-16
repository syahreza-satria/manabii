import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/state";
import { ReviewSession, type ReviewCard } from "@/features/review/review-session";
import { requireUser } from "@/lib/auth/session";
import { todayIn } from "@/lib/utils/date";
import type { Kanji, Vocabulary } from "@/types/db";

export const metadata: Metadata = { title: "Review" };
const SESSION_SIZE = 30;

export default async function ReviewPage() {
  const { supabase, user, profile } = await requireUser();
  const today = todayIn(profile.timezone);
  const [{ data: due }, { data: all }] = await Promise.all([
    supabase.from("review_schedules").select("item_type,item_id,due_date").eq("user_id", user.id).lte("due_date", today).order("due_date").limit(SESSION_SIZE),
    supabase.from("review_schedules").select("interval_days,repetitions,due_date").eq("user_id", user.id),
  ]);
  const schedules = (due ?? []) as { item_type: "vocabulary" | "kanji"; item_id: string }[];
  const vocabIds = schedules.filter((s) => s.item_type === "vocabulary").map((s) => s.item_id);
  const kanjiIds = schedules.filter((s) => s.item_type === "kanji").map((s) => s.item_id);
  const [v, k] = await Promise.all([
    vocabIds.length ? supabase.from("vocabulary").select("id,word,reading,romaji,meaning_id").in("id", vocabIds) : { data: [] },
    kanjiIds.length ? supabase.from("kanji").select("id,char,meaning_id,onyomi,kunyomi,examples").in("id", kanjiIds) : { data: [] },
  ]);
  const vm = new Map(((v.data ?? []) as Vocabulary[]).map((x) => [x.id, x]));
  const km = new Map(((k.data ?? []) as Kanji[]).map((x) => [x.id, x]));
  const cards: ReviewCard[] = schedules.flatMap((s): ReviewCard[] => {
    if (s.item_type === "vocabulary") { const x = vm.get(s.item_id); return x ? [{ itemType: "vocabulary", itemId: x.id, front: x.word, reading: x.reading, back: x.meaning_id, detail: `${x.reading} · ${x.romaji}`, speak: x.reading }] : []; }
    const x = km.get(s.item_id);
    return x ? [{ itemType: "kanji", itemId: x.id, front: x.char, back: x.meaning_id, detail: `音 ${x.onyomi.join("、") || "—"} ・ 訓 ${x.kunyomi.join("、") || "—"}`, speak: x.examples[0]?.reading ?? x.char }] : [];
  });

  const rows = (all ?? []) as { interval_days: number; repetitions: number; due_date: string }[];
  const mastered = rows.filter((r) => r.interval_days >= 21).length;
  const newCards = rows.filter((r) => r.repetitions === 0 && r.interval_days === 0).length;
  const stats = [["Total kartu", rows.length], ["Baru / lupa", newCards], ["Sedang dipelajari", rows.length - mastered - newCards], ["Dikuasai (≥21 hari)", mastered], ["Jatuh tempo", rows.filter((r) => r.due_date <= today).length]] as const;

  return (
    <div className="space-y-6">
      <PageHeader ja="復習" title="Review" description="Pengulangan berjarak: kartu yang sulit muncul lebih sering, yang mudah makin jarang." />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5">{stats.map(([label, n]) => <li key={label}><Card className="p-4"><p className="text-2xl font-extrabold">{n}</p><p className="text-xs text-muted-foreground">{label}</p></Card></li>)}</ul>
      {cards.length ? <ReviewSession cards={cards} streak={profile.current_streak} totalXp={profile.total_xp} /> : (
        <EmptyState title={rows.length ? "Tidak ada kartu jatuh tempo" : "Belum ada kartu review"} description={rows.length ? "Kembali lagi besok, atau tambahkan kata baru." : "Tambahkan kosakata atau kanji ke review dari halaman Kosakata dan Latihan Kanji."}
          action={<div className="flex gap-2"><Button asChild><Link href="/vocabulary">Ke Kosakata</Link></Button><Button asChild variant="outline"><Link href="/practice/kanji">Ke Kanji</Link></Button></div>} />
      )}
    </div>
  );
}
