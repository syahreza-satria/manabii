import type { Metadata } from "next";
import Link from "next/link";
import { BarChart3, BookOpen, Brain, GraduationCap, Languages, Sparkles } from "lucide-react";
import { HeroIllustration } from "@/components/layout/hero-illustration";
import { Reveal } from "@/components/layout/reveal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SITE } from "@/lib/constants/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE.name} (${SITE.nameJa}) — Belajar Bahasa Jepang dari Nol sampai JLPT` },
  description: SITE.description,
  alternates: { canonical: "/" },
};

const FEATURES = [
  { icon: Sparkles, title: "Pelajaran interaktif", text: "Delapan jenis latihan: pilihan ganda, susun kata, pasangkan, mendengar, dan lainnya, dengan umpan balik instan." },
  { icon: BookOpen, title: "Pembangun kosakata", text: "Ratusan kata N5 per kategori, lengkap dengan furigana, romaji, contoh kalimat, dan suara." },
  { icon: Languages, title: "Tata bahasa", text: "Penjelasan berbahasa Indonesia, pola kalimat, contoh, dan latihan untuk tiap pola." },
  { icon: Brain, title: "Latihan kanji", text: "Arti, onyomi, kunyomi, dan animasi urutan goresan untuk kanji dasar." },
  { icon: GraduationCap, title: "Persiapan JLPT", text: "Jalur N5 sampai N1, latihan per bagian, dan ujian tiruan dengan batas waktu." },
  { icon: BarChart3, title: "Pantau kemajuan", text: "XP, streak, target harian, pencapaian, dan grafik akurasi belajarmu." },
];

const PATH = [
  { code: "ひ", name: "Hiragana", note: "104 karakter", status: "Tersedia" },
  { code: "カ", name: "Katakana", note: "104 karakter", status: "Tersedia" },
  { code: "N5", name: "JLPT N5", note: "Kosakata, tata bahasa, ujian tiruan", status: "Tersedia" },
  { code: "N4", name: "JLPT N4", note: "Dalam persiapan", status: "Segera" },
  { code: "N3", name: "JLPT N3", note: "Dalam persiapan", status: "Segera" },
  { code: "N2–N1", name: "JLPT N2 & N1", note: "Dalam persiapan", status: "Segera" },
];

const STEPS = [
  ["Pilih levelmu", "Mulai dari Hiragana atau langsung ke N5."],
  ["Selesaikan pelajaran interaktif", "Jawab soal, dapatkan umpan balik dan penjelasan."],
  ["Latihan & ulangi", "Flashcard berjarak membantu kata menetap di ingatan."],
  ["Pantau kemajuan", "Lihat XP, streak, dan akurasi dari hari ke hari."],
];

export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="seigaiha pointer-events-none absolute inset-0 text-brand opacity-[0.06]" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p lang="ja" className="mb-3 font-serif-jp text-sm font-semibold tracking-[0.3em] text-brand">まなび · 学び</p>
            <h1 className="text-4xl leading-[1.1] font-extrabold tracking-tight sm:text-5xl">Start Your Japanese Journey with Manabii.</h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Platform belajar bahasa Jepang yang terstruktur dan menyenangkan: dari Hiragana pertama hingga persiapan JLPT, dengan latihan interaktif dan pengulangan berjarak.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/register">Start Learning</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/learn">Explore Lessons</Link></Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Gratis. Progresmu tersimpan di akunmu.</p>
          </div>
          <Reveal><HeroIllustration className="mx-auto w-full max-w-md" /></Reveal>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="text-3xl font-extrabold tracking-tight">Semua yang kamu perlukan</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Satu tempat untuk belajar, berlatih, dan mengukur kemajuan.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 0.05}>
              <Card className="h-full p-6 transition-transform hover:-translate-y-1">
                <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-sakura text-sakura-foreground"><Icon className="size-6" aria-hidden="true" /></span>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="path" className="scroll-mt-20 bg-muted/60 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-extrabold tracking-tight">Jalur belajar</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">Belajar bertahap. Materi N4–N1 sedang disiapkan dan ditandai jelas sebagai “Segera”.</p>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PATH.map((p) => (
              <li key={p.name}>
                <Card className="flex h-full items-center gap-4 p-5">
                  <span lang="ja" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-card text-xl font-bold text-primary ring-2 ring-sakura">{p.code}</span>
                  <div className="min-w-0">
                    <p className="font-bold">{p.name}</p>
                    <p className="text-sm text-muted-foreground">{p.note}</p>
                  </div>
                  <span className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${p.status === "Tersedia" ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}>{p.status}</span>
                </Card>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
        <h2 className="text-3xl font-extrabold tracking-tight">Cara kerja</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span className="mb-3 grid size-10 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{i + 1}</span>
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="px-4 pb-20">
        <div className="mx-auto max-w-4xl rounded-[2rem] bg-primary p-10 text-center text-primary-foreground">
          <h2 className="text-3xl font-extrabold">Siap melangkah pertama?</h2>
          <p className="mx-auto mt-2 max-w-xl opacity-90">Lima menit sehari sudah cukup untuk memulai kebiasaan belajar bahasa Jepang.</p>
          <Button asChild size="lg" variant="outline" className="mt-6 border-transparent"><Link href="/register">Buat akun gratis</Link></Button>
        </div>
      </section>
    </>
  );
}
