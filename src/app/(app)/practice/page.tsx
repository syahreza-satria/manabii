import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/state";

export const metadata: Metadata = { title: "Latihan kana & kanji" };

const ITEMS = [
  { href: "/practice/kana/hiragana", ja: "ひらがな", title: "Hiragana", text: "Pengenalan, pengucapan, pasangkan, kuis acak, dan latihan menulis." },
  { href: "/practice/kana/katakana", ja: "カタカナ", title: "Katakana", text: "Pengenalan, pengucapan, pasangkan, kuis acak, dan latihan menulis." },
  { href: "/practice/kanji", ja: "漢字", title: "Kanji", text: "Arti, onyomi, kunyomi, jumlah goresan, urutan goresan, dan contoh kata." },
];

export default function PracticePage() {
  return (
    <div className="space-y-8">
      <PageHeader ja="練習" title="Latihan kana & kanji" description="Pilih sistem tulisan yang ingin kamu latih." />
      <div className="grid gap-4 sm:grid-cols-3">
        {ITEMS.map((i) => (
          <Link key={i.href} href={i.href}><Card className="h-full p-6 transition-all hover:-translate-y-1 hover:border-primary"><p lang="ja" className="font-serif-jp text-4xl text-brand">{i.ja}</p><h2 className="mt-3 text-lg font-bold">{i.title}</h2><p className="mt-1 text-sm text-muted-foreground">{i.text}</p></Card></Link>
        ))}
      </div>
    </div>
  );
}
