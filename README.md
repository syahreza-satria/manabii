# Manabii (まなび)

*Learn Japanese, One Step at a Time.* Platform belajar bahasa Jepang berbasis web: pelajaran interaktif, kosakata, tata bahasa, kanji dengan urutan goresan, flashcard SRS, persiapan JLPT, XP/streak/pencapaian, dan statistik.

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Storage) · Zod · React Hook Form · Recharts · Motion.

## Status fitur
| Area | Status |
|---|---|
| Landing, Auth (email+sandi, reset, Google*), dashboard, jalur belajar, pemutar pelajaran (8 tipe soal), kosakata, tata bahasa, latihan kana/kanji, review SRS, JLPT N5, statistik, pengaturan, papan peringkat | ✅ ada |
| Materi: Hiragana & Katakana lengkap, 788 kosakata N5, 81 pola tata bahasa N5, 95 kanji (+goresan), 118 pelajaran / 770 soal | ✅ ada (belum ditinjau penutur asli) |
| JLPT N4–N1 | ⛔ kursus ada, **belum ada materi** (ditandai “Segera hadir”) |
| Notifikasi, tantangan harian, hapus akun mandiri, UI bahasa Inggris, penilaian tulisan tangan, `meaning_en` | ⛔ belum ada |

\* Google OAuth butuh konfigurasi di dasbor Supabase.

## Menjalankan
Prasyarat: Node 20.9+ dan proyek Supabase (atau Supabase CLI + Docker untuk lokal).

```bash
cp .env.example .env.local     # isi NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
```

**Database** — pilih satu:
```bash
# A. Supabase CLI (lokal/terhubung)
supabase link --project-ref <ref> && supabase db push && psql "$DATABASE_URL" -f supabase/seed.sql
# B. Dasbor: jalankan berkas di supabase/migrations/ berurutan (SQL Editor), lalu supabase/seed.sql (±2 MB; lebih mudah dengan psql)
```
Lalu di Supabase → Authentication → URL Configuration: set *Site URL* ke `NEXT_PUBLIC_SITE_URL` dan tambahkan `…/auth/callback` ke *Redirect URLs*. Untuk Google: Authentication → Providers → Google.

```bash
npm run dev      # http://localhost:3000
```

## Variabel lingkungan
| Variabel | Fungsi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Koneksi Supabase (anon key aman di klien; keamanan ditegakkan RLS) |
| `NEXT_PUBLIC_SITE_URL` | URL publik (tautan reset password, OAuth, sitemap) |

Aplikasi **tidak** memakai service role key. Jangan menambahkannya.

## Deploy (Vercel)
Impor repo, set tiga variabel di atas, build default (`npm run build`). GitHub Pages **tidak** cocok (butuh server).

## Kualitas
```bash
npm run lint && npm run typecheck && npm test && npm run validate
```
`tests/db.test.ts` menjalankan migrasi + seed di Postgres nyata (PGlite, dengan shim skema `auth`/`storage`) dan menguji RLS, kebocoran kunci jawaban, XP-sekali, streak, SM-2, dan pencapaian. **Belum diuji** terhadap Supabase sungguhan (PostgREST/GoTrue/Storage) maupun lewat browser; lakukan uji manual sebelum rilis.

## Keamanan singkat
Klien tidak bisa membaca kunci jawaban atau menulis XP/progres langsung; semua lewat fungsi `SECURITY DEFINER`. Profil hanya bisa mengubah kolom preferensi. Lihat `supabase/migrations/*_rls.sql` dan `*_functions.sql`.

## Materi & atribusi
Materi di `data/*.json` → `npm run seed:generate`. Lihat [CONTRIBUTING.md](CONTRIBUTING.md) dan [ATTRIBUTION.md](ATTRIBUTION.md) (KanjiVG, CC BY-SA 3.0). Kode: [MIT](LICENSE).
