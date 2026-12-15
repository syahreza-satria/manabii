import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/state";
import { KanjiBrowser } from "@/features/kanji/kanji-browser";
import { requireUser } from "@/lib/auth/session";
import type { Kanji } from "@/types/db";

export const metadata: Metadata = { title: "Latihan kanji" };

export default async function KanjiPracticePage() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("kanji").select("id,char,meaning_id,meaning_en,onyomi,kunyomi,stroke_count,stroke_paths,examples").order("stroke_count").order("char");
  if (error) throw new Error(error.message);
  return (
    <div className="space-y-6">
      <p><Link href="/practice" className="text-sm font-semibold text-primary hover:underline">← Latihan</Link></p>
      <PageHeader ja="漢字" title="Latihan kanji" description="95 kanji N5. Pilih kanji untuk melihat arti, bacaan, dan animasi urutan goresan." />
      <KanjiBrowser kanji={(data ?? []) as Kanji[]} />
      <p className="text-xs text-muted-foreground">Data goresan: KanjiVG © Ulrich Apel, CC BY-SA 3.0. Contoh kalimat untuk kanji belum tersedia (hanya contoh kata).</p>
      <p className="text-sm text-muted-foreground">Latihan terstruktur: <Link className="font-semibold text-primary underline" href="/learn/basic-kanji">jalur Kanji Dasar</Link>.</p>
    </div>
  );
}
