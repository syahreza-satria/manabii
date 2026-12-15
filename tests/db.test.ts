// Menguji migrasi, RLS, dan fungsi SQL di Postgres nyata (PGlite) dengan shim skema `auth` ala Supabase.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..", "supabase");
const ALICE = "00000000-0000-4000-8000-00000000000a";
const BOB = "00000000-0000-4000-8000-00000000000b";
let db: PGlite;

const SHIM = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to authenticated;
grant insert, select on storage.objects to authenticated;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
`;

type Row = Record<string, unknown>;
/** Jalankan SQL sebagai pengguna login (role authenticated + JWT sub). */
async function as<T = Row>(user: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`select set_config('request.jwt.claim.sub', '${user ?? ""}', false); set role ${user ? "authenticated" : "anon"};`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role;");
  }
}
const admin = async <T = Row>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows;

/** Bangun jawaban benar untuk sebuah soal (membaca kunci sebagai superuser). */
async function correctAnswer(exerciseId: string, type: string): Promise<unknown> {
  const opts = await admin<{ id: string; label: string; match_label: string | null; is_correct: boolean; position: number }>(
    "select id, label, match_label, is_correct, position from exercise_options where exercise_id = $1 order by position", [exerciseId]);
  if (type === "word_arrangement") return { order: opts.map((o) => o.label) };
  if (type === "matching_pairs") return { pairs: Object.fromEntries(opts.map((o) => [o.label, o.match_label])) };
  if (opts.length) return { option_id: opts.find((o) => o.is_correct)!.id };
  const [{ answer_key }] = await admin<{ answer_key: { accepted: string[] } }>("select answer_key from exercises where id = $1", [exerciseId]);
  return { text: answer_key.accepted[0] };
}

async function playLesson(user: string, lessonId: string, opts: { wrongFirst?: boolean } = {}) {
  const [{ start_lesson_attempt: attempt }] = await as<{ start_lesson_attempt: string }>(user, "select start_lesson_attempt($1)", [lessonId]);
  const exercises = await admin<{ id: string; type: string }>("select id, type from exercises where lesson_id = $1 order by position", [lessonId]);
  for (const [i, ex] of exercises.entries()) {
    const answer = opts.wrongFirst && i === 0 ? { option_id: "00000000-0000-4000-8000-000000000000", text: "zzz", order: [], pairs: {} } : await correctAnswer(ex.id, ex.type);
    await as(user, "select check_answer($1, $2, $3::jsonb)", [attempt, ex.id, JSON.stringify(answer)]);
  }
  const [{ finish_lesson_attempt: result }] = await as<{ finish_lesson_attempt: Row }>(user, "select finish_lesson_attempt($1, 30)", [attempt]);
  return { attempt, result };
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SHIM);
  for (const f of readdirSync(join(root, "migrations")).sort()) await db.exec(readFileSync(join(root, "migrations", f), "utf8"));
  await db.exec(readFileSync(join(root, "seed.sql"), "utf8"));
  await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values
    ('${ALICE}', 'alice@example.com', '{"display_name":"Alice"}'), ('${BOB}', 'bob@example.com', '{}');`);
});
afterAll(async () => { await db?.close(); });

const lessonId = async (course: string, slug: string) =>
  (await admin<{ id: string }>("select l.id from lessons l join courses c on c.id = l.course_id where c.slug = $1 and l.slug = $2", [course, slug]))[0].id;

describe("seed & profil", () => {
  it("membuat profil otomatis dan menyemai konten lengkap", async () => {
    const [p] = await as<{ display_name: string }>(ALICE, "select display_name from profiles");
    expect(p.display_name).toBe("Alice");
    expect((await as<{ n: number }>(ALICE, "select count(*)::int n from kana"))[0].n).toBe(208);
    expect((await as<{ n: number }>(ALICE, "select count(*)::int n from vocabulary"))[0].n).toBe(788);
    expect((await as<{ n: number }>(ALICE, "select count(*)::int n from kanji"))[0].n).toBe(95);
    expect((await as<{ n: number }>(ALICE, "select count(*)::int n from grammar_topics"))[0].n).toBe(81);
  });
  it("anon tidak dapat membaca konten", async () => {
    await expect(as(null, "select * from vocabulary")).rejects.toThrow(/permission denied/);
  });
});

describe("RLS & kunci jawaban", () => {
  it("avatar: hanya boleh menulis ke folder milik sendiri", async () => {
    await as(ALICE, "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [`${ALICE}/a.png`]);
    await expect(as(ALICE, "insert into storage.objects (bucket_id, name) values ('avatars', $1)", [`${BOB}/a.png`])).rejects.toThrow(/row-level security/);
  });
  it("kunci jawaban tidak terbaca klien", async () => {
    await expect(as(ALICE, "select answer_key from exercises limit 1")).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, "select is_correct from exercise_options limit 1")).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, "select * from exercise_options limit 1")).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, "select position from exercise_options limit 1")).rejects.toThrow(/permission denied/);
    expect((await as(ALICE, "select id, prompt, type from exercises limit 1")).length).toBe(1);
  });
  it("pelajaran draft tersembunyi", async () => {
    await admin("update lessons set status = 'draft' where id = $1", [await lessonId("hiragana", "hiragana-a")]);
    expect(await as(ALICE, "select 1 from lessons l join courses c on c.id = l.course_id where c.slug = 'hiragana' and l.slug = 'hiragana-a'")).toHaveLength(0);
    await admin("update lessons set status = 'published' where status = 'draft'");
  });
  it("pengguna tidak dapat mengubah XP/streak atau menulis progres langsung", async () => {
    await expect(as(ALICE, "update profiles set total_xp = 99999 where id = $1", [ALICE])).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, "insert into user_lesson_progress (user_id, lesson_id, completed_at) select $1, id, now() from lessons limit 1", [ALICE])).rejects.toThrow(/permission denied/);
    await expect(as(ALICE, "insert into user_achievements (user_id, achievement_id) select $1, id from achievements limit 1", [ALICE])).rejects.toThrow(/permission denied/);
    await as(ALICE, "update profiles set display_name = 'Alice B' where id = $1", [ALICE]);
    expect((await as<{ display_name: string }>(ALICE, "select display_name from profiles"))[0].display_name).toBe("Alice B");
  });
  it("data pengguna lain tidak terlihat", async () => {
    expect(await as(BOB, "select * from profiles")).toHaveLength(1);
    expect((await as<{ id: string }>(BOB, "select id from profiles"))[0].id).toBe(BOB);
  });
});

describe("mesin pelajaran", () => {
  it("get_lesson_exercises tidak membocorkan kunci, urutan, atau pasangan", async () => {
    const [{ get_lesson_exercises: ex }] = await as<{ get_lesson_exercises: Row[] }>(ALICE, "select get_lesson_exercises($1)", [await lessonId("fundamentals", "greetings")]);
    const flat = JSON.stringify(ex);
    expect(flat).not.toMatch(/is_correct|answer_key|position|match_label/);
    const matching = ex.find((e) => e.type === "matching_pairs")!;
    expect(matching.left).toHaveLength(4);
    expect(matching.right).toHaveLength(4);
    const arrange = ex.find((e) => e.type === "word_arrangement")!;
    expect([...(arrange.tokens as string[])].sort()).toEqual(["ありがとう", "ございます"].sort());
    expect((await as(ALICE, "select get_lesson_exercises($1)", [await lessonId("hiragana", "hiragana-a")])).length).toBe(1);
    await expect(as(null, "select get_lesson_exercises($1)", [await lessonId("hiragana", "hiragana-a")])).rejects.toThrow(/permission denied/);
  });
  it("urutan susun kata yang salah ditolak", async () => {
    const id = await lessonId("fundamentals", "greetings");
    const [{ start_lesson_attempt: a }] = await as<{ start_lesson_attempt: string }>(ALICE, "select start_lesson_attempt($1)", [id]);
    const [ex] = await admin<{ id: string }>("select id from exercises where lesson_id = $1 and type = 'word_arrangement'", [id]);
    const r = await as<{ check_answer: { is_correct: boolean } }>(ALICE, "select check_answer($1,$2,$3::jsonb)", [a, ex.id, JSON.stringify({ order: ["ございます", "ありがとう"] })]);
    expect(r[0].check_answer.is_correct).toBe(false);
  });
  it("pasangan yang tertukar ditolak", async () => {
    const id = await lessonId("fundamentals", "greetings");
    const [{ start_lesson_attempt: a }] = await as<{ start_lesson_attempt: string }>(ALICE, "select start_lesson_attempt($1)", [id]);
    const [ex] = await admin<{ id: string }>("select id from exercises where lesson_id = $1 and type = 'matching_pairs'", [id]);
    const r = await as<{ check_answer: { is_correct: boolean } }>(ALICE, "select check_answer($1,$2,$3::jsonb)", [a, ex.id,
      JSON.stringify({ pairs: { "ありがとう": "Selamat malam", "こんばんは": "Terima kasih", "さようなら": "Selamat tidur", "おやすみなさい": "Selamat tinggal" } })]);
    expect(r[0].check_answer.is_correct).toBe(false);
  });
  it("memberi XP sekali, dan 0 XP saat mengulang", async () => {
    const id = await lessonId("hiragana", "hiragana-a");
    const first = await playLesson(ALICE, id);
    expect(first.result).toMatchObject({ accuracy: 100, passed: true, first_completion: true });
    const xp1 = Number(first.result.xp);
    expect(xp1).toBeGreaterThan(15);
    const second = await playLesson(ALICE, id);
    expect(second.result).toMatchObject({ first_completion: false });
    const [prof] = await as<{ total_xp: number; current_streak: number }>(ALICE, "select total_xp, current_streak from profiles");
    expect(prof.current_streak).toBe(1);
    // total = XP pelajaran + bonus pencapaian "Pelajaran Pertama" (20); tidak ada XP dari pengulangan
    expect(prof.total_xp).toBe(xp1 + Number(second.result.xp) + 20);
    expect(Number(second.result.xp)).toBe(0);
    const [{ attempts }] = await as<{ attempts: number }>(ALICE, "select attempts from user_lesson_progress");
    expect(attempts).toBe(2);
  });
  it("selesai ganda pada percobaan yang sama tidak menambah XP", async () => {
    const id = await lessonId("hiragana", "hiragana-k");
    const { attempt, result } = await playLesson(ALICE, id);
    const before = (await as<{ total_xp: number }>(ALICE, "select total_xp from profiles"))[0].total_xp;
    const again = await as<{ finish_lesson_attempt: Row }>(ALICE, "select finish_lesson_attempt($1, 30)", [attempt]);
    expect(Number(again[0].finish_lesson_attempt.xp)).toBe(Number(result.xp));
    expect((await as<{ total_xp: number }>(ALICE, "select total_xp from profiles"))[0].total_xp).toBe(before);
  });
  it("dua percobaan pada pelajaran yang sama hanya memberi XP kelulusan sekali (berurutan; konkurensi dijamin kunci baris)", async () => {
    const id = await lessonId("hiragana", "hiragana-s");
    const starts = await Promise.all([1, 2].map(() => as<{ start_lesson_attempt: string }>(BOB, "select start_lesson_attempt($1)", [id])));
    const attempts = starts.map((s) => s[0].start_lesson_attempt);
    const exercises = await admin<{ id: string; type: string }>("select id, type from exercises where lesson_id = $1", [id]);
    for (const a of attempts) for (const ex of exercises) await as(BOB, "select check_answer($1,$2,$3::jsonb)", [a, ex.id, JSON.stringify(await correctAnswer(ex.id, ex.type))]);
    await as(BOB, "select finish_lesson_attempt($1, 10)", [attempts[0]]);
    await as(BOB, "select finish_lesson_attempt($1, 10)", [attempts[1]]);
    const awarded = await admin<{ n: number }>("select count(*)::int n from lesson_attempts where user_id = $1 and xp_awarded > 0", [BOB]);
    expect(awarded[0].n).toBe(1);
  });
  it("tidak bisa menyelesaikan sebelum menjawab semua soal", async () => {
    const id = await lessonId("hiragana", "hiragana-t");
    const [{ start_lesson_attempt: a }] = await as<{ start_lesson_attempt: string }>(ALICE, "select start_lesson_attempt($1)", [id]);
    await expect(as(ALICE, "select finish_lesson_attempt($1, 5)", [a])).rejects.toThrow(/incomplete/);
  });
  it("soal dari pelajaran lain / percobaan orang lain ditolak", async () => {
    const [{ start_lesson_attempt: a }] = await as<{ start_lesson_attempt: string }>(ALICE, "select start_lesson_attempt($1)", [await lessonId("hiragana", "hiragana-n")]);
    const [other] = await admin<{ id: string }>("select e.id from exercises e join lessons l on l.id = e.lesson_id where l.slug = 'hiragana-m' limit 1");
    await expect(as(ALICE, "select check_answer($1,$2,'{}'::jsonb)", [a, other.id])).rejects.toThrow(/not in lesson/);
    const [mine] = await admin<{ id: string }>("select e.id from exercises e join lessons l on l.id = e.lesson_id where l.slug = 'hiragana-n' limit 1");
    await expect(as(BOB, "select check_answer($1,$2,'{}'::jsonb)", [a, mine.id])).rejects.toThrow(/attempt not found/);
  });
  it("jawaban salah dihitung dan menurunkan akurasi; jawaban pertama final", async () => {
    const id = await lessonId("hiragana", "hiragana-h");
    const { result } = await playLesson(ALICE, id, { wrongFirst: true });
    expect(Number(result.accuracy)).toBeLessThan(100);
    expect(Number(result.correct) + 1).toBe(Number(result.total));
  });
  it("semua tipe soal tulisan tangan dapat dijawab benar (isian, susun, pasangan, membaca)", async () => {
    for (const [course, slug] of [["fundamentals", "greetings"], ["fundamentals", "self-introduction"], ["fundamentals", "days-and-time"], ["jlpt-n5", "reading-basics"]] as const) {
      const { result } = await playLesson(BOB, await lessonId(course, slug));
      expect(result, `${course}/${slug}`).toMatchObject({ accuracy: 100, passed: true });
    }
  });
  it("jawaban teks: normalisasi spasi/tanda baca, jawaban salah ditolak", async () => {
    const id = await lessonId("fundamentals", "self-introduction");
    const [{ start_lesson_attempt: a }] = await as<{ start_lesson_attempt: string }>(ALICE, "select start_lesson_attempt($1)", [id]);
    const [ex] = await admin<{ id: string }>("select id from exercises where lesson_id = $1 and type = 'translation'", [id]);
    const res = await as<{ check_answer: { is_correct: boolean } }>(ALICE, "select check_answer($1,$2,$3::jsonb)", [a, ex.id, JSON.stringify({ text: "Watashi wa gakusei desu." })]);
    expect(res[0].check_answer.is_correct).toBe(true);
    const [ex2] = await admin<{ id: string }>("select id from exercises where lesson_id = $1 and type = 'fill_blank'", [id]);
    expect((await as<{ check_answer: { is_correct: boolean } }>(ALICE, "select check_answer($1,$2,$3::jsonb)", [a, ex2.id, JSON.stringify({ text: "" })]))[0].check_answer.is_correct).toBe(false);
  });
});

describe("gamifikasi & review", () => {
  it("membuka pencapaian 'Pelajaran Pertama' sekali saja", async () => {
    const rows = await as<{ code: string }>(ALICE, "select a.code from user_achievements ua join achievements a on a.id = ua.achievement_id");
    expect(rows.map((r) => r.code)).toEqual(["first_lesson"]);
  });
  it("Hiragana Master terbuka setelah semua pelajaran selesai", async () => {
    const lessons = await admin<{ id: string }>("select l.id from lessons l join courses c on c.id = l.course_id where c.slug = 'hiragana' order by l.position, l.slug");
    for (const l of lessons) await playLesson(BOB, l.id);
    const rows = await as<{ code: string }>(BOB, "select a.code from user_achievements ua join achievements a on a.id = ua.achievement_id");
    expect(rows.map((r) => r.code)).toContain("hiragana_master");
  });
  it("50 kata dipelajari membuka '50 Kata Pertama' lewat refresh_my_achievements", async () => {
    await admin("insert into user_vocabulary_progress (user_id, vocabulary_id) select $1, id from vocabulary limit 50", [BOB]);
    const [{ refresh_my_achievements: unlocked }] = await as<{ refresh_my_achievements: string[] }>(BOB, "select refresh_my_achievements()");
    expect(unlocked).toContain("50 Kata Pertama");
    expect((await as<{ refresh_my_achievements: string[] }>(BOB, "select refresh_my_achievements()"))[0].refresh_my_achievements).toEqual([]);
  });
  it("ujian tiruan JLPT membuka 'Ujian JLPT Pertama'", async () => {
    await playLesson(ALICE, await lessonId("jlpt-n5", "mock-exam-1"));
    const rows = await as<{ code: string }>(ALICE, "select a.code from user_achievements ua join achievements a on a.id = ua.achievement_id");
    expect(rows.map((r) => r.code)).toContain("first_jlpt_test");
  });
  it("SM-2: jadwal & XP review dibatasi", async () => {
    const [v] = await admin<{ id: string }>("select id from vocabulary limit 1");
    const g = async (grade: number) => (await as<{ grade_review: Row }>(ALICE, "select grade_review('vocabulary', $1, $2, 5)", [v.id, grade]))[0].grade_review;
    expect(await g(2)).toMatchObject({ interval_days: 1 });
    expect(await g(2)).toMatchObject({ interval_days: 3 });
    expect(Number((await g(3)).interval_days)).toBeGreaterThan(3);
    expect(await g(0)).toMatchObject({ interval_days: 0 });
    await expect(as(ALICE, "select grade_review('vocabulary', $1, 9, 0)", [v.id])).rejects.toThrow(/invalid grade/);
    const [s] = await as<{ ease: string; repetitions: number }>(ALICE, "select ease, repetitions from review_schedules");
    expect(s.repetitions).toBe(0);
    expect(Number(s.ease)).toBeGreaterThanOrEqual(1.3);
  });
  it("papan peringkat hanya menampilkan nama & XP dan menghormati opt-out", async () => {
    const rows = await as<{ display_name: string; xp: string; is_me: boolean }>(ALICE, "select * from get_leaderboard('weekly')");
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(Object.keys(rows[0]).sort()).toEqual(["display_name", "is_me", "rank", "xp"]);
    await as(BOB, "update profiles set show_on_leaderboard = false where id = $1", [BOB]);
    const after = await as<{ display_name: string }>(ALICE, "select * from get_leaderboard('weekly')");
    expect(after.some((r) => r.display_name === "Pelajar" || r.display_name === "bob")).toBe(false);
  });
});
