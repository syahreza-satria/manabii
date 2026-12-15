import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/state";
import { KanaPractice } from "@/features/kanji/kana-practice";
import { requireUser } from "@/lib/auth/session";
import type { Kana } from "@/types/db";

export const metadata: Metadata = { title: "Latihan kana" };

export default async function KanaPracticePage({ params }: { params: Promise<{ script: string }> }) {
  const { script } = await params;
  if (script !== "hiragana" && script !== "katakana") notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("kana").select("*").eq("script", script).order("position");
  if (error) throw new Error(error.message);
  const label = script === "hiragana" ? "Hiragana" : "Katakana";
  return (
    <div className="space-y-6">
      <p><Link href="/practice" className="text-sm font-semibold text-primary hover:underline">← Latihan</Link></p>
      <PageHeader ja={script === "hiragana" ? "ひらがな" : "カタカナ"} title={`Latihan ${label}`} description="Ketuk karakter untuk mendengar bunyinya. Gunakan tab untuk berganti mode latihan." />
      <KanaPractice kana={(data ?? []) as Kana[]} script={script} />
      <p className="text-sm text-muted-foreground">Ingin belajar terstruktur? Buka <Link className="font-semibold text-primary underline" href={`/learn/${script}`}>jalur {label}</Link>.</p>
    </div>
  );
}
