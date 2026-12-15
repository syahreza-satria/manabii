import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SpeakButton } from "@/components/vocabulary/speak-button";
import { GrammarPractice } from "@/features/grammar/practice";
import { requireUser } from "@/lib/auth/session";
import type { GrammarTopic } from "@/types/db";

export const metadata: Metadata = { title: "Tata bahasa" };

export default async function GrammarDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("grammar_topics").select("*").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const topic = data as GrammarTopic;
  const { data: related } = topic.related_slugs.length ? await supabase.from("grammar_topics").select("slug,pattern,title").in("slug", topic.related_slugs) : { data: [] };

  return (
    <div className="space-y-6">
      <p><Link href="/grammar" className="text-sm font-semibold text-primary hover:underline">← Tata bahasa</Link></p>
      <header>
        <p className="text-sm font-semibold text-brand">{topic.category}</p>
        <h1 lang="ja" className="font-serif-jp text-4xl font-bold">{topic.pattern}</h1>
        <p className="text-lg text-muted-foreground">{topic.title}</p>
      </header>
      <Card><CardHeader><CardTitle>Penjelasan</CardTitle></CardHeader><CardContent><p className="leading-relaxed">{topic.explanation}</p></CardContent></Card>
      <Card>
        <CardHeader><CardTitle>Contoh</CardTitle></CardHeader>
        <CardContent><ul className="space-y-4">
          {topic.examples.map((ex) => (
            <li key={ex.jp} className="flex items-start gap-2">
              <SpeakButton text={ex.jp} label="Putar contoh" />
              <div><p lang="ja" className="text-lg font-semibold">{ex.jp}</p><p className="text-muted-foreground">{ex.id}</p></div>
            </li>
          ))}
        </ul></CardContent>
      </Card>
      {topic.practice.length ? <Card><CardHeader><CardTitle>Latihan</CardTitle></CardHeader><CardContent><GrammarPractice items={topic.practice} /></CardContent></Card> : null}
      {related?.length ? (
        <section aria-labelledby="rel"><h2 id="rel" className="mb-2 font-bold">Pola terkait</h2>
          <ul className="flex flex-wrap gap-2">{related.map((r) => <li key={r.slug}><Link className="inline-block rounded-full border-2 bg-card px-4 py-2 text-sm font-semibold hover:border-primary" href={`/grammar/${r.slug}`}><span lang="ja">{r.pattern}</span> · {r.title}</Link></li>)}</ul>
        </section>
      ) : null}
    </div>
  );
}
