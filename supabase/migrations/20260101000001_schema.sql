-- Manabii — skema inti. Semua tabel memakai UUID, timestamp created_at/updated_at, dan FK eksplisit.

-- ---------------------------------------------------------------------------
-- Enum
-- ---------------------------------------------------------------------------
create type public.content_status as enum ('draft', 'published');
create type public.course_kind as enum ('writing', 'fundamentals', 'jlpt');
create type public.lesson_kind as enum ('lesson', 'mock_exam');
create type public.exercise_type as enum (
  'multiple_choice', 'translation', 'fill_blank', 'word_arrangement',
  'matching_pairs', 'listening', 'character_recognition', 'reading_comprehension'
);
create type public.item_type as enum ('vocabulary', 'kanji', 'grammar', 'kana');

-- updated_at otomatis
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profil pengguna (1:1 dengan auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Pelajar' check (char_length(display_name) between 1 and 60),
  avatar_url text,
  ui_language text not null default 'id' check (ui_language in ('id', 'en')),
  proficiency_level text not null default 'beginner' check (proficiency_level in ('beginner', 'N5', 'N4', 'N3', 'N2', 'N1')),
  daily_goal_minutes integer not null default 10 check (daily_goal_minutes in (5, 10, 15, 20, 30)),
  notifications_enabled boolean not null default true,
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  timezone text not null default 'Asia/Jakarta',
  show_on_leaderboard boolean not null default true,
  total_xp integer not null default 0 check (total_xp >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_active_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Konten pembelajaran: level -> course -> chapter -> unit -> lesson -> exercise
-- ---------------------------------------------------------------------------
create table public.course_levels (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,            -- 'beginner', 'N5' ... 'N1'
  name text not null,
  position integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger course_levels_updated before update on public.course_levels for each row execute function public.set_updated_at();

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  title_ja text,
  description text not null default '',
  kind public.course_kind not null,
  level_id uuid references public.course_levels (id),
  position integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index courses_kind_position_idx on public.courses (kind, position);
create trigger courses_updated before update on public.courses for each row execute function public.set_updated_at();

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, position)
);
create trigger chapters_updated before update on public.chapters for each row execute function public.set_updated_at();

create table public.units (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  title text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (chapter_id, position)
);
create trigger units_updated before update on public.units for each row execute function public.set_updated_at();

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade, -- denormalisasi untuk rute /learn/[course]/[lesson]
  slug text not null,
  title text not null,
  summary text not null default '',
  objectives text[] not null default '{}',
  kind public.lesson_kind not null default 'lesson',
  xp_reward integer not null default 20 check (xp_reward between 0 and 500),
  time_limit_seconds integer check (time_limit_seconds is null or time_limit_seconds > 0),
  position integer not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, slug),
  unique (unit_id, position)
);
create index lessons_course_idx on public.lessons (course_id, status);
create trigger lessons_updated before update on public.lessons for each row execute function public.set_updated_at();

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  type public.exercise_type not null,
  prompt text not null,            -- teks soal (Indonesia)
  prompt_ja text,                  -- teks Jepang yang ditampilkan (kanji/kalimat/teks bacaan)
  audio_text text,                 -- teks yang dibacakan TTS (listening)
  explanation text not null default '',
  answer_key jsonb,                -- jawaban teks yang diterima; TIDAK dapat dibaca klien (lihat RLS)
  position integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lesson_id, position)
);
create trigger exercises_updated before update on public.exercises for each row execute function public.set_updated_at();

create table public.exercise_options (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  label text not null,
  match_label text,                -- sisi kanan untuk matching_pairs
  is_correct boolean not null default false, -- TIDAK dapat dibaca klien
  position integer not null,       -- urutan benar untuk word_arrangement
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (exercise_id, position)
);
create trigger exercise_options_updated before update on public.exercise_options for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Referensi: kana, kosakata, tata bahasa, kanji
-- ---------------------------------------------------------------------------
create table public.kana (
  id uuid primary key default gen_random_uuid(),
  script text not null check (script in ('hiragana', 'katakana')),
  char text not null,
  romaji text not null,
  kana_group text not null check (kana_group in ('gojuon', 'dakuten', 'handakuten', 'yoon')),
  row_key text not null,
  position integer not null,
  example_word text,
  example_romaji text,
  example_meaning text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (script, char)
);
create trigger kana_updated before update on public.kana for each row execute function public.set_updated_at();

create table public.vocabulary_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_id text not null,
  name_en text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger vocabulary_categories_updated before update on public.vocabulary_categories for each row execute function public.set_updated_at();

create table public.vocabulary (
  id uuid primary key default gen_random_uuid(),
  word text not null,                -- penulisan (kanji atau kana)
  reading text not null,             -- kana (dipakai untuk furigana & TTS)
  romaji text not null,
  meaning_id text not null,          -- Indonesia
  meaning_en text,                   -- Inggris (belum semua terisi)
  category_id uuid not null references public.vocabulary_categories (id),
  level_id uuid not null references public.course_levels (id),
  example_ja text,
  example_id text,
  example_en text,
  reviewed boolean not null default false,   -- sudah ditinjau penutur asli?
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (word, reading, category_id)
);
create index vocabulary_category_idx on public.vocabulary (category_id);
create index vocabulary_level_idx on public.vocabulary (level_id);
create index vocabulary_search_idx on public.vocabulary using gin (
  to_tsvector('simple', coalesce(word, '') || ' ' || coalesce(reading, '') || ' ' || coalesce(romaji, '') || ' ' || coalesce(meaning_id, '') || ' ' || coalesce(meaning_en, ''))
);
create trigger vocabulary_updated before update on public.vocabulary for each row execute function public.set_updated_at();

create table public.grammar_topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  level_id uuid not null references public.course_levels (id),
  category text not null,
  pattern text not null,
  title text not null,
  explanation text not null,
  examples jsonb not null default '[]',   -- [{ jp, furigana?, id, en? }]
  practice jsonb not null default '[]',   -- [{ prompt, answer, choices[] }] — pelatihan mandiri, bukan penilaian XP
  related_slugs text[] not null default '{}',
  position integer not null default 0,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index grammar_level_idx on public.grammar_topics (level_id, position);
create trigger grammar_topics_updated before update on public.grammar_topics for each row execute function public.set_updated_at();

create table public.kanji (
  id uuid primary key default gen_random_uuid(),
  char text not null unique,
  meaning_id text not null,
  meaning_en text,
  onyomi text[] not null default '{}',
  kunyomi text[] not null default '{}',
  stroke_count integer not null check (stroke_count > 0),
  stroke_paths text[] not null default '{}',   -- path SVG KanjiVG (CC BY-SA 3.0), viewBox 0 0 109 109
  level_id uuid not null references public.course_levels (id),
  examples jsonb not null default '[]',        -- [{ word, reading, meaning }]
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger kanji_updated before update on public.kanji for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Gamifikasi
-- ---------------------------------------------------------------------------
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null,
  icon text not null default 'award',
  xp_reward integer not null default 0 check (xp_reward >= 0),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger achievements_updated before update on public.achievements for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Data pengguna
-- ---------------------------------------------------------------------------
create table public.user_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, course_id)
);
create trigger user_enrollments_updated before update on public.user_enrollments for each row execute function public.set_updated_at();

create table public.lesson_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  total_exercises integer,
  correct_exercises integer,
  seconds_spent integer,
  xp_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lesson_attempts_user_idx on public.lesson_attempts (user_id, lesson_id);
create trigger lesson_attempts_updated before update on public.lesson_attempts for each row execute function public.set_updated_at();

create table public.user_lesson_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  completed_at timestamptz,
  best_accuracy numeric(5, 2) check (best_accuracy between 0 and 100),
  attempts integer not null default 0,
  xp_awarded_at timestamptz,         -- XP kelulusan hanya diberikan sekali (anti-duplikasi)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, lesson_id)
);
create trigger user_lesson_progress_updated before update on public.user_lesson_progress for each row execute function public.set_updated_at();

create table public.user_exercise_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  attempt_id uuid not null references public.lesson_attempts (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  answer jsonb not null,
  is_correct boolean not null,
  created_at timestamptz not null default now(),
  unique (attempt_id, exercise_id)   -- satu jawaban per soal per percobaan
);
create index user_exercise_answers_user_idx on public.user_exercise_answers (user_id, created_at);

create table public.user_vocabulary_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  vocabulary_id uuid not null references public.vocabulary (id) on delete cascade,
  learned_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, vocabulary_id)
);
create trigger user_vocabulary_progress_updated before update on public.user_vocabulary_progress for each row execute function public.set_updated_at();

create table public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_type public.item_type not null,
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);

create table public.review_schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_type public.item_type not null,
  item_id uuid not null,
  ease numeric(4, 2) not null default 2.5 check (ease >= 1.3),
  interval_days integer not null default 0 check (interval_days >= 0),
  repetitions integer not null default 0 check (repetitions >= 0),
  due_date date not null default current_date,
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, item_type, item_id)
);
create index review_schedules_due_idx on public.review_schedules (user_id, due_date);
create trigger review_schedules_updated before update on public.review_schedules for each row execute function public.set_updated_at();

create table public.user_daily_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  activity_date date not null,
  xp integer not null default 0,
  seconds integer not null default 0,
  lessons_completed integer not null default 0,
  exercises_total integer not null default 0,
  exercises_correct integer not null default 0,
  reviews integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, activity_date)
);
create index user_daily_activity_date_idx on public.user_daily_activity (activity_date);
create trigger user_daily_activity_updated before update on public.user_daily_activity for each row execute function public.set_updated_at();

create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);
