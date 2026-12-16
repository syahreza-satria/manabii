# CLAUDE.md — Manabii (まなび)

Platform belajar bahasa Jepang berbasis web (Indonesia-first) dari pemula sampai JLPT. **v2** menggantikan situs statis v1.x (HTML/JS, localStorage).

## Stack (terkunci)
Next.js (App Router, `src/proxy.ts`), React, **TypeScript**, **Tailwind CSS v4** + komponen gaya shadcn/ui (ditulis tangan di `src/components/ui`), Lucide, Motion, Zod, React Hook Form, Recharts.
Backend: **Supabase** (PostgreSQL, Auth, Storage). Server Components secara default; `"use client"` hanya untuk interaktivitas.
Hosting: Vercel (butuh server; **tidak bisa** GitHub Pages).

## Aturan penting
1. **Kunci jawaban tidak boleh sampai ke klien.** `exercises.answer_key` dan seluruh tabel `exercise_options` tidak punya hak SELECT untuk `authenticated`. Klien mengambil soal lewat RPC `get_lesson_exercises()` (opsi diacak di server) dan menilai lewat `check_answer()`.
2. **XP/streak/progres hanya ditulis fungsi SECURITY DEFINER** (`finish_lesson_attempt`, `grade_review`, …). Jangan beri klien hak UPDATE/INSERT ke tabel-tabel itu, dan jangan pakai service role key di aplikasi.
3. **XP kelulusan hanya sekali per pelajaran** (`user_lesson_progress.xp_awarded_at`). Jaga invarian ini bila mengubah `finish_lesson_attempt`.
4. Materi hidup di `data/*.json` → `npm run seed:generate` → `supabase/seed.sql` (UUID deterministik, idempoten). **Jangan sunting seed.sql manual**; CI memeriksa seed tidak basi.
5. Pelajaran tulisan tangan ada di `scripts/seed-lessons.mjs`. Semua teks/terjemahan Jepang harus akurat; tandai `reviewed: false` bila belum ditinjau penutur asli.
6. Teks UI berbahasa Indonesia; nama berkas/variabel/komentar kode berbahasa Inggris atau Indonesia singkat seperti kode yang ada. Teks Jepang dibungkus `lang="ja"`.
7. Perubahan skema = migrasi baru di `supabase/migrations/` (jangan ubah migrasi yang sudah diterapkan di lingkungan nyata). Tambah/ubah tes di `tests/db.test.ts` untuk setiap perubahan fungsi/RLS.

**Level XP** (Lv 1–50) dihitung murni dari `profiles.total_xp` di `src/lib/learning/level.ts` (ambang kumulatif 25·n·(n−1)); tidak ada kolom database. Beda dengan "level kemahiran" (`proficiency_level`, pilihan pengguna).

## Struktur
```
src/app/(marketing)  landing, privacy, terms     src/features/*   logika per domain (actions.ts = Server Actions)
src/app/(auth)       login/register/forgot/reset src/components/* ui, layout, exercises, vocabulary
src/app/(app)        dashboard, learn, vocabulary, grammar, practice, review, jlpt, statistics, leaderboard, settings
src/lib/supabase     client/server/proxy         src/lib/learning/path.ts  status kunci/terbuka pelajaran (murni, ada tes)
supabase/migrations  skema, RLS, fungsi, storage supabase/seed.sql (dihasilkan)
tests/               vitest: db.test.ts (PGlite = Postgres nyata), path, exercise-view
```

## Perintah
`npm run dev` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run validate` (data JSON) · `npm run seed:generate` · `npm run build` (butuh env Supabase; boleh dummy untuk build).

## Konvensi
Commit kecil, Conventional Commits. Komponen fungsi + hooks; logika murni dipisah agar bisa dites. Hormati `prefers-reduced-motion`. Kontras teks ≥ 4.5:1 (tombol utama memakai `--primary` #C94545, bukan merah brand #E85D5D, karena kontras).

## Belum diimplementasikan (jangan berpura-pura ada)
Notifikasi push/email, tantangan harian, penghapusan akun mandiri, terjemahan antarmuka Inggris, materi JLPT N4–N1, penilaian tulisan tangan otomatis, kalimat contoh kanji, `meaning_en` kosakata (kolom ada, belum terisi), e2e browser.
