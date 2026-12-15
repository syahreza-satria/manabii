import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/state";
import { VocabCard } from "@/components/vocabulary/vocab-card";
import { requireUser } from "@/lib/auth/session";
import type { Vocabulary, VocabularyCategory } from "@/types/db";

export const metadata: Metadata = { title: "Kosakata" };
const PAGE_SIZE = 24;

interface SP { q?: string; kategori?: string; level?: string; tampil?: string; hal?: string }

function href(sp: SP, patch: Partial<SP>) {
  const next = { ...sp, ...patch };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `/vocabulary?${s}` : "/vocabulary";
}

export default async function VocabularyPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  const page = Math.max(1, Number(sp.hal) || 1);
  const q = (sp.q ?? "").replace(/[,()%*\\]/g, " ").trim().slice(0, 60);

  const [{ data: cats }, { data: levels }, favRes, learnedRes] = await Promise.all([
    supabase.from("vocabulary_categories").select("id,slug,name_id,name_en,position").order("position"),
    supabase.from("course_levels").select("id,code").order("position"),
    supabase.from("user_favorites").select("item_id").eq("user_id", user.id).eq("item_type", "vocabulary"),
    supabase.from("user_vocabulary_progress").select("vocabulary_id").eq("user_id", user.id),
  ]);
  const categories = (cats ?? []) as VocabularyCategory[];
  const favIds = new Set((favRes.data ?? []).map((r) => r.item_id as string));
  const learnedIds = new Set((learnedRes.data ?? []).map((r) => r.vocabulary_id as string));

  let query = supabase.from("vocabulary")
    .select("id,word,reading,romaji,meaning_id,meaning_en,category_id,level_id,example_ja,example_id,example_en", { count: "exact" })
    .order("romaji").order("id");
  const cat = categories.find((c) => c.slug === sp.kategori);
  if (cat) query = query.eq("category_id", cat.id);
  const lvl = (levels ?? []).find((l) => l.code === sp.level);
  if (lvl) query = query.eq("level_id", lvl.id);
  if (q) query = query.or(["word", "reading", "romaji", "meaning_id", "meaning_en"].map((c) => `${c}.ilike.%${q}%`).join(","));
  if (sp.tampil === "favorit") query = query.in("id", favIds.size ? [...favIds] : ["00000000-0000-0000-0000-000000000000"]);
  if (sp.tampil === "dipelajari") query = query.in("id", learnedIds.size ? [...learnedIds] : ["00000000-0000-0000-0000-000000000000"]);

  const { data, count, error } = await query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  const words = (data ?? []) as Vocabulary[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const catName = new Map(categories.map((c) => [c.id, c.name_id]));
  const chip = (active: boolean) => `rounded-full border-2 px-4 py-1.5 text-sm font-semibold ${active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/60"}`;

  return (
    <div className="space-y-6">
      <PageHeader ja="単語" title="Kosakata" description={`${count ?? 0} kata${q ? ` untuk “${q}”` : ""}. Cari, tandai, dan tambahkan ke review.`}>
        <Button asChild variant="secondary"><Link href={`/vocabulary/flashcards${cat ? `?kategori=${cat.slug}` : ""}`}>Mode flashcard</Link></Button>
      </PageHeader>

      <form action="/vocabulary" method="get" className="flex flex-wrap gap-3" role="search">
        <label htmlFor="q" className="sr-only">Cari kata</label>
        <input id="q" name="q" defaultValue={q} placeholder="Cari kata Jepang, romaji, atau arti…" className="h-11 min-w-0 flex-1 rounded-2xl border-2 border-input bg-card px-4" />
        {sp.kategori ? <input type="hidden" name="kategori" value={sp.kategori} /> : null}
        {sp.level ? <input type="hidden" name="level" value={sp.level} /> : null}
        {sp.tampil ? <input type="hidden" name="tampil" value={sp.tampil} /> : null}
        <Button type="submit">Cari</Button>
      </form>

      <div className="flex flex-wrap gap-2" aria-label="Filter">
        <Link className={chip(!sp.kategori)} href={href(sp, { kategori: undefined, hal: undefined })}>Semua kategori</Link>
        {categories.map((c) => <Link key={c.id} className={chip(sp.kategori === c.slug)} href={href(sp, { kategori: c.slug, hal: undefined })} title={c.name_en}>{c.name_id}</Link>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {(levels ?? []).map((l) => <Link key={l.id} className={chip(sp.level === l.code)} href={href(sp, { level: sp.level === l.code ? undefined : (l.code as string), hal: undefined })}>{l.code === "beginner" ? "Pemula" : l.code}</Link>)}
        <Link className={chip(sp.tampil === "favorit")} href={href(sp, { tampil: sp.tampil === "favorit" ? undefined : "favorit", hal: undefined })}>★ Favorit</Link>
        <Link className={chip(sp.tampil === "dipelajari")} href={href(sp, { tampil: sp.tampil === "dipelajari" ? undefined : "dipelajari", hal: undefined })}>✓ Dipelajari</Link>
      </div>

      {words.length === 0 ? (
        <EmptyState title="Tidak ada kata ditemukan" description="Coba kata kunci lain atau hapus filter." action={<Button asChild variant="outline"><Link href="/vocabulary">Hapus filter</Link></Button>} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {words.map((w) => <li key={w.id}><VocabCard word={w} category={catName.get(w.category_id) ?? ""} favorite={favIds.has(w.id)} learned={learnedIds.has(w.id)} /></li>)}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Halaman" className="flex items-center justify-center gap-3">
          <Button asChild variant="outline" size="sm" className={page <= 1 ? "pointer-events-none opacity-40" : ""}><Link href={href(sp, { hal: String(page - 1) })} aria-disabled={page <= 1}>← Sebelumnya</Link></Button>
          <span className="text-sm">Halaman {page} dari {pages}</span>
          <Button asChild variant="outline" size="sm" className={page >= pages ? "pointer-events-none opacity-40" : ""}><Link href={href(sp, { hal: String(page + 1) })} aria-disabled={page >= pages}>Berikutnya →</Link></Button>
        </nav>
      ) : null}
    </div>
  );
}
