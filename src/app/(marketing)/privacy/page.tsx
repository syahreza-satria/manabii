import type { Metadata } from "next";

export const metadata: Metadata = { title: "Kebijakan Privasi", description: "Bagaimana Manabii mengelola data akun dan progres belajar Anda." };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-14 leading-relaxed">
      <h1 className="text-3xl font-extrabold">Kebijakan Privasi</h1>
      <p className="rounded-xl bg-sakura p-4 text-sm text-sakura-foreground">Ini adalah draf awal dan bukan nasihat hukum. Tinjau dan sesuaikan dengan kondisi layanan Anda sebelum peluncuran publik.</p>
      <h2 className="pt-4 text-xl font-bold">Data yang kami simpan</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Email dan kata sandi (disimpan sebagai hash oleh Supabase Auth), serta nama tampilan dan avatar opsional.</li>
        <li>Progres belajar: pelajaran selesai, jawaban, XP, streak, jadwal review, favorit, dan pencapaian.</li>
      </ul>
      <h2 className="pt-4 text-xl font-bold">Penggunaan</h2>
      <p>Data dipakai hanya untuk menjalankan fitur belajar. Papan peringkat hanya menampilkan nama tampilan dan XP, dan dapat dimatikan di Pengaturan.</p>
      <h2 className="pt-4 text-xl font-bold">Suara</h2>
      <p>Suara pengucapan memakai synthesizer bawaan browser; teks tidak dikirim ke layanan pihak ketiga oleh Manabii.</p>
      <h2 className="pt-4 text-xl font-bold">Penghapusan</h2>
      <p>Hubungi pengelola layanan untuk meminta penghapusan akun dan data.</p>
    </article>
  );
}
