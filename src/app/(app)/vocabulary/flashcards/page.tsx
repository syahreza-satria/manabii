import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/ui/state";
import { FlashcardDeck } from "@/features/vocabulary/flashcard-deck";
import { requireUser } from "@/lib/auth/session";
import type { Vocabulary } from "@/types/db";

export const metadata: Metadata = { title: "Flashcard kosakata" };

export default async function VocabFlashcardsPage({ searchParams }: { searchParams: Promise<{ kategori?: string }> }) {
  const { kategori } = await searchParams;
  const { supabase } = await requireUser();
  let query = supabase.from("vocabulary").select("id,word,reading,romaji,meaning_id,meaning_en,category_id,level_id,example_ja,example_id,example_en").order("id").limit(30);
  if (kategori) {
    const { data: cat } = await supabase.from("vocabulary_categories").select("id").eq("slug", kategori).maybeSingle();
    if (cat) query = query.eq("category_id", cat.id);
  }
  const { data } = await query;
  const words = (data ?? []) as Vocabulary[];
  return (
    <div className="space-y-6">
      <p><Link href="/vocabulary" className="text-sm font-semibold text-primary hover:underline">← Kosakata</Link></p>
      <PageHeader title="Flashcard kosakata" description="Jelajahi kata dengan kartu. Untuk pengulangan berjadwal, tambahkan kata ke Review." />
      {words.length ? <FlashcardDeck initial={words} /> : <EmptyState title="Tidak ada kata" />}
    </div>
  );
}
