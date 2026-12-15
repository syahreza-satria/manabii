import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui/state";
import { getLeaderboard } from "@/features/gamification/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Papan peringkat" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const { periode } = await searchParams;
  const monthly = periode === "bulanan";
  const { supabase } = await requireUser();
  const rows = await getLeaderboard(supabase, monthly ? "monthly" : "weekly");
  return (
    <div className="space-y-6">
      <PageHeader ja="順位" title="Papan peringkat" description="Bersaing ramah: yang tampil hanya nama tampilan dan XP. Kamu bisa menyembunyikan diri di Pengaturan." />
      <div className="flex gap-2 text-sm font-semibold">
        <Link className={`rounded-full px-4 py-1.5 ${!monthly ? "bg-primary text-primary-foreground" : "bg-muted"}`} href="/leaderboard">Mingguan</Link>
        <Link className={`rounded-full px-4 py-1.5 ${monthly ? "bg-primary text-primary-foreground" : "bg-muted"}`} href="/leaderboard?periode=bulanan">Bulanan</Link>
      </div>
      {rows.length ? (
        <ol className="space-y-2">
          {rows.map((r) => (
            <li key={`${r.rank}-${r.display_name}`} className={`flex items-center gap-4 rounded-2xl border px-4 py-3 ${r.is_me ? "border-primary bg-sakura/40" : "bg-card"}`}>
              <span className="w-8 text-lg font-extrabold tabular-nums">{r.rank}</span>
              <span className="flex-1 font-semibold">{r.display_name}{r.is_me ? " (kamu)" : ""}</span>
              <span className="font-bold tabular-nums">{Number(r.xp).toLocaleString("id-ID")} XP</span>
            </li>
          ))}
        </ol>
      ) : <EmptyState title="Belum ada peringkat" description="Selesaikan pelajaran untuk mendapat XP periode ini." />}
    </div>
  );
}
