# Berkontribusi

## Materi (paling dibutuhkan)
1. Sunting `data/*.json` (kana, kosakata, tata bahasa, kanji). Aturan format ada di `data/schema/*.json`.
2. `npm run validate` → `npm run seed:generate` → commit **dua-duanya** (`data/` dan `supabase/seed.sql`). CI gagal bila seed basi.
3. Pelajaran tulisan tangan (salam, angka, membaca): `scripts/seed-lessons.mjs`. Pastikan bahasa Jepangnya akurat dan bentuk soalnya sesuai komentar di berkas itu.
4. Koreksi terjemahan sangat diharapkan: seluruh materi masih `reviewed: false` (`npm run review-report`).

## Kode
`npm run lint && npm run typecheck && npm test`. Perubahan fungsi SQL/RLS wajib disertai tes di `tests/db.test.ts`. Skema diubah lewat migrasi baru, bukan menyunting migrasi lama. Baca [CLAUDE.md](CLAUDE.md) untuk aturan keamanan (kunci jawaban, XP).
