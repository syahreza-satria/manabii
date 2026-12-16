import type { Metadata } from "next";
import Link from "next/link";
import { StaggerGroup, StaggerItem } from "@/components/layout/stagger";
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
      <StaggerGroup className="grid gap-4 sm:grid-cols-3">
        {ITEMS.map((i) => (
          <StaggerItem key={i.href} className="h-full"><Link href={i.href} className="lift block h-full rounded-[var(--radius-card)]"><Card className="h-full p-6"><p lang="ja" className="font-serif-jp text-4xl text-brand">{i.ja}</p><h2 className="mt-3 text-lg font-bold">{i.title}</h2><p className="mt-1 text-sm text-muted-foreground">{i.text}</p></Card></Link></StaggerItem>
        ))}
      </StaggerGroup>
    </div>
  );
}
