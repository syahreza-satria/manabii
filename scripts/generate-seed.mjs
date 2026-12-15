// Membuat supabase/seed.sql dari materi di data/*.json + pelajaran tulisan tangan di scripts/seed-lessons.mjs.
// UUID deterministik (UUIDv5) → seed aman dijalankan ulang (on conflict do update). Jalankan: npm run seed:generate
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { handwrittenLessons } from "./seed-lessons.mjs";

const read = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../data/${name}.json`, import.meta.url)), "utf8"));
const hiragana = read("hiragana");
const katakana = read("katakana");
const vocab = read("vocab-n5");
const themes = read("themes");
const grammar = read("grammar-n5");
const kanji = read("kanji-n5");
const strokes = read("strokes").strokes;

// ---- util ----------------------------------------------------------------------------
const NS = Buffer.from("6ba7b8109dad11d180b400c04fd430c8", "hex"); // namespace UUID (DNS)
export function uuid5(key) {
  const h = createHash("sha1").update(NS).update(`manabii:${key}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}
const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replaceAll("'", "''")}'`);
const arr = (a) => (a.length ? `array[${a.map(q).join(",")}]::text[]` : "'{}'::text[]");
const json = (v) => `${q(JSON.stringify(v))}::jsonb`;
const bool = (b) => (b ? "true" : "false");

function rng(seed) {
  let a = parseInt(createHash("md5").update(seed).digest("hex").slice(0, 8), 16) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffled = (list, seed) => {
  const r = rng(seed);
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** Ambil `n` pengecoh unik (label berbeda dari jawaban) secara deterministik. */
const pickDistractors = (pool, label, n, seed, get = (x) => x) => {
  const seen = new Set([label]);
  const out = [];
  for (const item of shuffled(pool, seed)) {
    const l = get(item);
    if (seen.has(l)) continue;
    seen.add(l);
    out.push(l);
    if (out.length === n) break;
  }
  return out;
};

const out = [];
const emit = (s) => out.push(s);

// ---- Level, kategori, pencapaian ---------------------------------------------------------
const LEVELS = [
  ["beginner", "Pemula", 0], ["N5", "JLPT N5", 1], ["N4", "JLPT N4", 2], ["N3", "JLPT N3", 3], ["N2", "JLPT N2", 4], ["N1", "JLPT N1", 5],
];
const levelId = (code) => uuid5(`level:${code}`);
for (const [code, name, pos] of LEVELS) {
  emit(`insert into public.course_levels (id, code, name, position) values (${q(levelId(code))}, ${q(code)}, ${q(name)}, ${pos})
  on conflict (id) do update set name = excluded.name, position = excluded.position;`);
}

const EN_THEME = {
  salam: "Greetings & expressions", angka: "Numbers", waktu: "Time & days", keluarga: "Family", "orang-pekerjaan": "People & occupations",
  sekolah: "School", "makanan-minuman": "Food & drinks", tempat: "Places", "kata-kerja": "Basic verbs", "kata-sifat": "Basic adjectives",
  hewan: "Animals", tubuh: "Body", pakaian: "Clothing & accessories", "cuaca-alam": "Weather & nature", transportasi: "Transportation",
  "rumah-benda": "Home & objects", "warna-bentuk": "Colors & shapes", "kata-keterangan": "Adverbs & connectors", belanja: "Shopping & money",
  kesehatan: "Health", hobi: "Hobbies & activities", perasaan: "Feelings & conditions",
};
const catId = (slug) => uuid5(`vcat:${slug}`);
themes.forEach((t, i) => {
  emit(`insert into public.vocabulary_categories (id, slug, name_id, name_en, position) values (${q(catId(t.id))}, ${q(t.id)}, ${q(t.label)}, ${q(EN_THEME[t.id] ?? t.label)}, ${i})
  on conflict (id) do update set name_id = excluded.name_id, name_en = excluded.name_en, position = excluded.position;`);
});

const ACHIEVEMENTS = [
  ["first_lesson", "Pelajaran Pertama", "Selesaikan pelajaran pertamamu.", "sparkles", 20],
  ["first_50_words", "50 Kata Pertama", "Tandai 50 kosakata sebagai sudah dipelajari.", "book-open", 50],
  ["streak_7", "Streak 7 Hari", "Belajar 7 hari berturut-turut.", "flame", 70],
  ["hiragana_master", "Master Hiragana", "Selesaikan semua pelajaran Hiragana.", "languages", 100],
  ["katakana_master", "Master Katakana", "Selesaikan semua pelajaran Katakana.", "languages", 100],
  ["first_jlpt_test", "Ujian JLPT Pertama", "Selesaikan satu ujian tiruan JLPT.", "graduation-cap", 50],
];
ACHIEVEMENTS.forEach(([code, name, desc, icon, xp], i) => {
  emit(`insert into public.achievements (id, code, name, description, icon, xp_reward, position) values (${q(uuid5(`ach:${code}`))}, ${q(code)}, ${q(name)}, ${q(desc)}, ${q(icon)}, ${xp}, ${i})
  on conflict (id) do update set name = excluded.name, description = excluded.description, icon = excluded.icon, xp_reward = excluded.xp_reward;`);
});

// ---- Referensi: kana, kosakata, tata bahasa, kanji ------------------------------------------
for (const [script, list] of [["hiragana", hiragana], ["katakana", katakana]]) {
  list.forEach((k, i) => {
    emit(`insert into public.kana (id, script, char, romaji, kana_group, row_key, position, example_word, example_romaji, example_meaning)
  values (${q(uuid5(`kana:${script}:${k.char}`))}, ${q(script)}, ${q(k.char)}, ${q(k.romaji)}, ${q(k.group)}, ${q(k.row)}, ${i}, ${q(k.example?.word)}, ${q(k.example?.romaji)}, ${q(k.example?.meaning)})
  on conflict (id) do update set romaji = excluded.romaji, example_word = excluded.example_word, example_romaji = excluded.example_romaji, example_meaning = excluded.example_meaning;`);
  });
}

const vocabId = (v) => uuid5(`vocab:${v.id}`);
for (const v of vocab) {
  emit(`insert into public.vocabulary (id, word, reading, romaji, meaning_id, category_id, level_id, example_ja, example_id, reviewed)
  values (${q(vocabId(v))}, ${q(v.word)}, ${q(v.kana)}, ${q(v.romaji)}, ${q(v.meaning)}, ${q(catId(v.theme))}, ${q(levelId(v.level))}, ${q(v.example?.jp)}, ${q(v.example?.id)}, ${bool(v.reviewed === true)})
  on conflict (id) do update set meaning_id = excluded.meaning_id, example_ja = excluded.example_ja, example_id = excluded.example_id;`);
}

const grammarSlug = (g) => g.id;
grammar.forEach((g, i) => {
  const practice = [{ prompt: g.exercise.prompt, answer: g.exercise.answer, choices: g.exercise.choices }];
  const related = grammar.filter((o) => o.id !== g.id && o.category === g.category).slice(0, 3).map(grammarSlug);
  emit(`insert into public.grammar_topics (id, slug, level_id, category, pattern, title, explanation, examples, practice, related_slugs, position, reviewed)
  values (${q(uuid5(`grammar:${g.id}`))}, ${q(grammarSlug(g))}, ${q(levelId("N5"))}, ${q(g.category)}, ${q(g.pattern)}, ${q(g.title)}, ${q(g.explanation)}, ${json(g.examples)}, ${json(practice)}, ${arr(related)}, ${i}, ${bool(g.reviewed === true)})
  on conflict (id) do update set explanation = excluded.explanation, examples = excluded.examples, practice = excluded.practice, related_slugs = excluded.related_slugs;`);
});

for (const k of kanji) {
  const examples = k.examples.map((e) => ({ word: e.word, reading: e.kana, meaning: e.meaning }));
  emit(`insert into public.kanji (id, char, meaning_id, onyomi, kunyomi, stroke_count, stroke_paths, level_id, examples, reviewed)
  values (${q(uuid5(`kanji:${k.char}`))}, ${q(k.char)}, ${q(k.meaning)}, ${arr(k.onyomi)}, ${arr(k.kunyomi)}, ${k.strokes}, ${arr(strokes[k.char] ?? [])}, ${q(levelId("N5"))}, ${json(examples)}, ${bool(k.reviewed === true)})
  on conflict (id) do update set meaning_id = excluded.meaning_id, stroke_paths = excluded.stroke_paths, examples = excluded.examples;`);
}

// ---- Kursus, bab, unit, pelajaran, soal -------------------------------------------------------
const stats = { courses: 0, lessons: 0, exercises: 0 };
function course({ slug, title, titleJa, description, kind, level, position, status = "published" }) {
  stats.courses++;
  emit(`insert into public.courses (id, slug, title, title_ja, description, kind, level_id, position, status)
  values (${q(uuid5(`course:${slug}`))}, ${q(slug)}, ${q(title)}, ${q(titleJa)}, ${q(description)}, ${q(kind)}, ${q(levelId(level))}, ${position}, ${q(status)})
  on conflict (id) do update set title = excluded.title, title_ja = excluded.title_ja, description = excluded.description, status = excluded.status;`);
  return { slug, chapters: 0 };
}
function chapter(c, title) {
  c.chapters += 1;
  const id = uuid5(`chapter:${c.slug}:${c.chapters}`);
  emit(`insert into public.chapters (id, course_id, title, position) values (${q(id)}, ${q(uuid5(`course:${c.slug}`))}, ${q(title)}, ${c.chapters})
  on conflict (id) do update set title = excluded.title;`);
  return { id, course: c, units: 0 };
}
function unit(ch, title) {
  ch.units += 1;
  const id = uuid5(`unit:${ch.id}:${ch.units}`);
  emit(`insert into public.units (id, chapter_id, title, position) values (${q(id)}, ${q(ch.id)}, ${q(title)}, ${ch.units})
  on conflict (id) do update set title = excluded.title;`);
  return { id, course: ch.course, lessons: 0 };
}

/** Pelajaran + soal. Soal berbentuk objek bergaya "authoring" (lihat pembuat soal di bawah). */
function lesson(u, { slug, title, summary = "", objectives = [], xp = 20, kind = "lesson", timeLimit = null, exercises }) {
  stats.lessons++;
  u.lessons += 1;
  const lessonId = uuid5(`lesson:${u.course.slug}:${slug}`);
  emit(`insert into public.lessons (id, unit_id, course_id, slug, title, summary, objectives, kind, xp_reward, time_limit_seconds, position, status)
  values (${q(lessonId)}, ${q(u.id)}, ${q(uuid5(`course:${u.course.slug}`))}, ${q(slug)}, ${q(title)}, ${q(summary)}, ${arr(objectives)}, ${q(kind)}, ${xp}, ${timeLimit ?? "null"}, ${u.lessons}, 'published')
  on conflict (id) do update set title = excluded.title, summary = excluded.summary, objectives = excluded.objectives, xp_reward = excluded.xp_reward, status = 'published';`);
  exercises.forEach((ex, i) => {
    stats.exercises++;
    const exId = uuid5(`exercise:${lessonId}:${i + 1}`);
    const answerKey = ex.accepted ? json({ accepted: ex.accepted }) : "null";
    emit(`insert into public.exercises (id, lesson_id, type, prompt, prompt_ja, audio_text, explanation, answer_key, position)
  values (${q(exId)}, ${q(lessonId)}, ${q(ex.type)}, ${q(ex.prompt)}, ${q(ex.promptJa)}, ${q(ex.audio)}, ${q(ex.explanation ?? "")}, ${answerKey}, ${i + 1})
  on conflict (id) do update set prompt = excluded.prompt, prompt_ja = excluded.prompt_ja, audio_text = excluded.audio_text, explanation = excluded.explanation, answer_key = excluded.answer_key;`);
    (ex.options ?? []).forEach((o, j) => {
      emit(`insert into public.exercise_options (id, exercise_id, label, match_label, is_correct, position)
  values (${q(uuid5(`option:${exId}:${j + 1}`))}, ${q(exId)}, ${q(o.label)}, ${q(o.match)}, ${bool(!!o.correct)}, ${j + 1})
  on conflict (id) do update set label = excluded.label, match_label = excluded.match_label, is_correct = excluded.is_correct;`);
    });
  });
}

// Pembuat soal
const choices = (correct, distractors, seed) =>
  shuffled([{ label: correct, correct: true }, ...distractors.map((label) => ({ label }))], seed);
const mc = ({ type = "multiple_choice", prompt, promptJa, audio, correct, distractors, explanation, seed }) => ({
  type, prompt, promptJa, audio, explanation, options: choices(correct, distractors, seed),
});
const matching = ({ prompt, pairs, explanation }) => ({
  type: "matching_pairs", prompt, explanation, options: pairs.map(([label, match]) => ({ label, match })),
});

// ---- Hiragana & Katakana -----------------------------------------------------------------------
const ROW_GROUPS = [
  ["Gojūon", (k) => k.group === "gojuon"],
  ["Dakuten & Handakuten", (k) => k.group === "dakuten" || k.group === "handakuten"],
  ["Yōon", (k) => k.group === "yoon"],
];
function kanaCourse(script, list, titleJa, title, position) {
  const label = script === "hiragana" ? "Hiragana" : "Katakana";
  const c = course({ slug: script, title, titleJa, description: `Kuasai seluruh ${label}: bentuk, bunyi, dan pengenalan cepat.`, kind: "writing", level: "beginner", position });
  for (const [groupName, pred] of ROW_GROUPS) {
    const ch = chapter(c, groupName);
    const rowKeys = [...new Set(list.filter(pred).map((k) => k.row))];
    for (const row of rowKeys) {
      const chars = list.filter((k) => k.row === row && pred(k));
      const u = unit(ch, `Baris ${row === "nn" ? "n (ん/ン)" : row}`);
      const others = list.filter((k) => !chars.includes(k));
      const exercises = chars.map((k) =>
        mc({
          type: "character_recognition",
          prompt: "Bagaimana cara membaca karakter ini?",
          promptJa: k.char,
          correct: k.romaji,
          distractors: pickDistractors(others, k.romaji, 3, `${script}:${k.char}`, (o) => o.romaji),
          explanation: `${k.char} dibaca “${k.romaji}”.${k.example ? ` Contoh: ${k.example.word} (${k.example.romaji}) = ${k.example.meaning}.` : ""}`,
          seed: `ord:${script}:${k.char}`,
        }),
      );
      if (chars.length >= 2) {
        exercises.push(matching({ prompt: "Pasangkan karakter dengan cara bacanya.", pairs: chars.map((k) => [k.char, k.romaji]), explanation: "Ulangi pasangan yang masih salah, lalu coba lagi." }));
      }
      const target = chars[chars.length - 1];
      exercises.push(
        mc({
          type: "listening",
          prompt: "Dengarkan, lalu pilih cara bacanya.",
          audio: target.char,
          correct: target.romaji,
          distractors: pickDistractors(others, target.romaji, 3, `listen:${script}:${target.char}`, (o) => o.romaji),
          explanation: `Bunyi tadi adalah “${target.romaji}” (${target.char}).`,
          seed: `ordl:${script}:${target.char}`,
        }),
      );
      lesson(u, {
        slug: `${script}-${row}`,
        title: `${label}: baris ${row === "nn" ? "n" : row} (${chars.map((k) => k.char).join(" ")})`,
        summary: `Kenali dan baca ${chars.map((k) => k.char).join(", ")}.`,
        objectives: [`Mengenali ${chars.length} karakter ${label}`, "Menghubungkan karakter dengan bunyinya", "Mengenali bunyi lewat pendengaran"],
        xp: 15,
        exercises,
      });
    }
  }
}
kanaCourse("hiragana", hiragana, "ひらがな", "Hiragana", 1);
kanaCourse("katakana", katakana, "カタカナ", "Katakana", 2);

// ---- Kanji dasar -------------------------------------------------------------------------------
{
  const c = course({ slug: "basic-kanji", title: "Kanji Dasar", titleJa: "漢字", description: "95 kanji N5 yang paling sering muncul: arti dan pengenalan.", kind: "writing", level: "beginner", position: 3 });
  const ch = chapter(c, "Kanji N5");
  for (let i = 0; i < kanji.length; i += 5) {
    const group = kanji.slice(i, i + 5);
    const n = i / 5 + 1;
    const u = unit(ch, `Kanji ${i + 1}–${i + group.length}`);
    const exercises = group.map((k) =>
      mc({
        type: "character_recognition",
        prompt: "Apa arti kanji ini?",
        promptJa: k.char,
        correct: k.meaning,
        distractors: pickDistractors(kanji, k.meaning, 3, `kanji:${k.char}`, (o) => o.meaning),
        explanation: `${k.char}: ${k.meaning}. Onyomi ${k.onyomi.join("、") || "—"}; kunyomi ${k.kunyomi.join("、") || "—"}; ${k.strokes} goresan.`,
        seed: `ordk:${k.char}`,
      }),
    );
    exercises.push(matching({ prompt: "Pasangkan kanji dengan artinya.", pairs: group.map((k) => [k.char, k.meaning]), explanation: "Buka halaman Latihan → Kanji untuk melihat urutan goresan." }));
    lesson(u, {
      slug: `kanji-${n}`,
      title: `Kanji ${group.map((k) => k.char).join(" ")}`,
      summary: `Kenali arti ${group.map((k) => k.char).join(", ")}.`,
      objectives: [`Mengenali arti ${group.length} kanji`, "Mencocokkan kanji dengan artinya"],
      xp: 20,
      exercises,
    });
  }
}

// ---- Dasar-dasar bahasa Jepang (tulisan tangan) --------------------------------------------------------
{
  const c = course({ slug: "fundamentals", title: "Dasar Bahasa Jepang", titleJa: "基本", description: "Salam, perkenalan diri, angka, serta waktu dan tanggal.", kind: "fundamentals", level: "beginner", position: 4 });
  for (const group of handwrittenLessons.filter((g) => g.chapter !== "JLPT N5 — Membaca")) {
    const ch = chapter(c, group.chapter);
    for (const l of group.lessons) {
      const u = unit(ch, l.title);
      lesson(u, {
        slug: l.slug, title: l.title, summary: l.summary, objectives: l.objectives, xp: 25,
        exercises: l.exercises.map((e, i) => {
          if (e.type === "matching_pairs") return matching(e);
          if (e.type === "word_arrangement") return { ...e, options: e.tokens.map((label) => ({ label })) };
          if (e.accepted) return e;
          return mc({ ...e, seed: `hw:${l.slug}:${i}` });
        }),
      });
    }
  }
}

// ---- JLPT N5 -------------------------------------------------------------------------------------------
const N5 = course({ slug: "jlpt-n5", title: "JLPT N5", titleJa: "日本語能力試験 N5", description: "Kosakata, tata bahasa, membaca, mendengar, dan ujian tiruan level N5.", kind: "jlpt", level: "N5", position: 5 });
{
  const ch = chapter(N5, "Kosakata");
  for (const t of themes) {
    const words = vocab.filter((v) => v.theme === t.id);
    const picked = shuffled(words, `n5-vocab:${t.id}`).slice(0, 8);
    const u = unit(ch, t.label);
    const exercises = picked.map((v) =>
      mc({
        prompt: "Apa arti kata ini?",
        promptJa: v.word === v.kana ? v.kana : `${v.word}（${v.kana}）`,
        correct: v.meaning,
        distractors: pickDistractors(words.length >= 8 ? words : vocab, v.meaning, 3, `v:${v.id}`, (o) => o.meaning),
        explanation: `${v.word} (${v.kana}, ${v.romaji}) = ${v.meaning}.${v.example ? ` Contoh: ${v.example.jp} — ${v.example.id}` : ""}`,
        seed: `ordv:${v.id}`,
      }),
    );
    const listen = picked[0];
    exercises.push(
      mc({
        type: "listening",
        prompt: "Dengarkan, lalu pilih artinya.",
        audio: listen.kana,
        correct: listen.meaning,
        distractors: pickDistractors(words.length >= 8 ? words : vocab, listen.meaning, 3, `vl:${listen.id}`, (o) => o.meaning),
        explanation: `${listen.kana} (${listen.romaji}) = ${listen.meaning}.`,
        seed: `ordvl:${listen.id}`,
      }),
    );
    lesson(u, { slug: `vocab-${t.id}`, title: `Kosakata: ${t.label}`, summary: t.description, objectives: ["Mengenali arti kata-kata baru", "Mengenali kata lewat pendengaran"], xp: 20, exercises });
  }
}
{
  const ch = chapter(N5, "Tata bahasa");
  const categories = [...new Set(grammar.map((g) => g.category))];
  let n = 0;
  for (const cat of categories) {
    const items = grammar.filter((g) => g.category === cat);
    for (let i = 0; i < items.length; i += 6) {
      const slice = items.slice(i, i + 6);
      n++;
      const u = unit(ch, `${cat} ${Math.floor(i / 6) + 1}`);
      const exercises = slice.map((g) => ({
        type: "fill_blank",
        prompt: `Lengkapi kalimat. Pola: ${g.pattern} (${g.title})`,
        promptJa: g.exercise.prompt,
        explanation: g.explanation,
        options: choices(g.exercise.answer, g.exercise.choices.filter((c) => c !== g.exercise.answer), `g:${g.id}`),
      }));
      lesson(u, { slug: `grammar-${n}`, title: `Tata bahasa: ${cat} ${Math.floor(i / 6) + 1}`, summary: slice.map((g) => g.pattern).join(" · "), objectives: slice.map((g) => g.title), xp: 25, exercises });
    }
  }
}
{
  const ch = chapter(N5, "Membaca & mendengar");
  const reading = handwrittenLessons.find((g) => g.chapter === "JLPT N5 — Membaca");
  for (const l of reading.lessons) {
    const u = unit(ch, l.title);
    lesson(u, { slug: l.slug, title: l.title, summary: l.summary, objectives: l.objectives, xp: 25, exercises: l.exercises.map((e, i) => mc({ ...e, seed: `rd:${l.slug}:${i}` })) });
  }
  const pool = shuffled(vocab, "n5-listening").slice(0, 10);
  const u = unit(ch, "Mendengar kata sehari-hari");
  lesson(u, {
    slug: "listening-basics", title: "Mendengar: kata sehari-hari", summary: "Dengarkan kata, pilih artinya.", objectives: ["Mengenali kata N5 lewat pendengaran"], xp: 25,
    exercises: pool.map((v) =>
      mc({ type: "listening", prompt: "Dengarkan, lalu pilih artinya.", audio: v.kana, correct: v.meaning, distractors: pickDistractors(vocab, v.meaning, 3, `ls:${v.id}`, (o) => o.meaning), explanation: `${v.kana} (${v.romaji}) = ${v.meaning}.`, seed: `ordls:${v.id}` }),
    ),
  });
}
{
  const ch = chapter(N5, "Ujian tiruan");
  const u = unit(ch, "Ujian tiruan N5 #1");
  const v = shuffled(vocab, "mock1-v").slice(0, 10);
  const g = shuffled(grammar, "mock1-g").slice(0, 10);
  const exercises = [
    ...v.map((w) =>
      mc({ prompt: "Apa arti kata ini?", promptJa: w.word === w.kana ? w.kana : `${w.word}（${w.kana}）`, correct: w.meaning, distractors: pickDistractors(vocab, w.meaning, 3, `m1v:${w.id}`, (o) => o.meaning), explanation: `${w.kana} (${w.romaji}) = ${w.meaning}.`, seed: `m1ov:${w.id}` }),
    ),
    ...g.map((t) => ({
      type: "fill_blank", prompt: `Lengkapi kalimat. Pola: ${t.pattern}`, promptJa: t.exercise.prompt, explanation: t.explanation,
      options: choices(t.exercise.answer, t.exercise.choices.filter((c) => c !== t.exercise.answer), `m1g:${t.id}`),
    })),
  ];
  lesson(u, { slug: "mock-exam-1", title: "Ujian tiruan N5 #1", summary: "20 soal campuran kosakata dan tata bahasa, dengan batas waktu 20 menit.", objectives: ["Mengukur kesiapan N5", "Berlatih mengatur waktu"], xp: 60, kind: "mock_exam", timeLimit: 1200, exercises });
}

// N4–N1: kursus dibuat (terlihat di jalur belajar) tetapi belum berisi pelajaran.
[["N4", 6], ["N3", 7], ["N2", 8], ["N1", 9]].forEach(([lv, pos]) => {
  course({ slug: `jlpt-${lv.toLowerCase()}`, title: `JLPT ${lv}`, titleJa: `日本語能力試験 ${lv}`, description: `Materi ${lv} belum tersedia.`, kind: "jlpt", level: lv, position: pos });
});

const header = `-- DIHASILKAN oleh scripts/generate-seed.mjs — jangan sunting manual. Jalankan: npm run seed:generate
-- ${stats.courses} kursus, ${stats.lessons} pelajaran, ${stats.exercises} soal, ${vocab.length} kosakata, ${grammar.length} tata bahasa, ${kanji.length} kanji, ${hiragana.length + katakana.length} kana.
begin;
`;
writeFileSync(fileURLToPath(new URL("../supabase/seed.sql", import.meta.url)), `${header}${out.join("\n")}\ncommit;\n`);
console.log(`seed.sql: ${stats.courses} kursus, ${stats.lessons} pelajaran, ${stats.exercises} soal`);
