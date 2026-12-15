import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/state";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Tata bahasa" };

export default async function GrammarPage() {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("grammar_topics").select("slug,category,pattern,title,position,course_levels(code)").order("position");
  if (error) throw new Error(error.message);
  const topics = (data ?? []) as unknown as { slug: string; category: string; pattern: string; title: string; course_levels: { code: string } }[];
  const levels = [...new Set(topics.map((t) => t.course_levels.code))];
  return (
    <div className="space-y-8">
      <PageHeader ja="文法" title="Tata bahasa" description="Pola kalimat dengan penjelasan berbahasa Indonesia, contoh, dan latihan." />
      {levels.map((level) => {
        const inLevel = topics.filter((t) => t.course_levels.code === level);
        const cats = [...new Set(inLevel.map((t) => t.category))];
        return (
          <section key={level} aria-labelledby={`lv-${level}`} className="space-y-5">
            <h2 id={`lv-${level}`} className="text-2xl font-extrabold">JLPT {level}</h2>
            {cats.map((cat) => (
              <div key={cat}>
                <h3 className="mb-2 font-bold text-muted-foreground">{cat}</h3>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {inLevel.filter((t) => t.category === cat).map((t) => (
                    <li key={t.slug}>
                      <Link href={`/grammar/${t.slug}`}><Card className="p-4 transition-colors hover:border-primary"><p lang="ja" className="text-lg font-bold">{t.pattern}</p><p className="text-sm text-muted-foreground">{t.title}</p></Card></Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        );
      })}
      <p className="text-xs text-muted-foreground">Catatan: contoh kalimat ditulis dalam kana (tanpa kanji), sehingga furigana tidak diperlukan. Materi belum ditinjau penutur asli.</p>
    </div>
  );
}
