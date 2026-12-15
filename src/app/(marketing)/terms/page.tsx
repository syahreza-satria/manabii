import type { Metadata } from "next";

export const metadata: Metadata = { title: "Ketentuan Layanan", description: "Ketentuan penggunaan platform belajar Manabii." };

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-14 leading-relaxed">
      <h1 className="text-3xl font-extrabold">Ketentuan Layanan</h1>
      <p className="rounded-xl bg-sakura p-4 text-sm text-sakura-foreground">Ini adalah draf awal dan bukan nasihat hukum. Tinjau dan sesuaikan sebelum peluncuran publik.</p>
      <h2 className="pt-4 text-xl font-bold">Penggunaan</h2>
      <p>Manabii disediakan untuk belajar pribadi. Jangan menyalahgunakan layanan, mencoba mengakses data pengguna lain, atau memanipulasi XP dan papan peringkat.</p>
      <h2 className="pt-4 text-xl font-bold">Materi</h2>
      <p>Materi disusun dengan hati-hati, namun sebagian belum ditinjau penutur asli. Laporkan kesalahan agar dapat diperbaiki.</p>
      <h2 className="pt-4 text-xl font-bold">Tanpa jaminan</h2>
      <p>Layanan diberikan apa adanya. Hasil ujian JLPT yang sebenarnya tidak dijamin oleh latihan di sini.</p>
    </article>
  );
}
