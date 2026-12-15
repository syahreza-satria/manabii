-- Row Level Security + hak akses per kolom.
-- Prinsip: klien hanya boleh MEMBACA konten terbit dan data miliknya sendiri.
-- Semua penulisan yang berdampak pada XP/streak/progres lewat fungsi SECURITY DEFINER (migrasi berikutnya),
-- sehingga pengguna tidak bisa memalsukan XP, jawaban, atau jadwal review dari klien.

-- Mulai dari nol: cabut hak bawaan Supabase, lalu beri secukupnya.
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

alter table public.profiles enable row level security;
alter table public.course_levels enable row level security;
alter table public.courses enable row level security;
alter table public.chapters enable row level security;
alter table public.units enable row level security;
alter table public.lessons enable row level security;
alter table public.exercises enable row level security;
alter table public.exercise_options enable row level security;
alter table public.kana enable row level security;
alter table public.vocabulary_categories enable row level security;
alter table public.vocabulary enable row level security;
alter table public.grammar_topics enable row level security;
alter table public.kanji enable row level security;
alter table public.achievements enable row level security;
alter table public.user_enrollments enable row level security;
alter table public.lesson_attempts enable row level security;
alter table public.user_lesson_progress enable row level security;
alter table public.user_exercise_answers enable row level security;
alter table public.user_vocabulary_progress enable row level security;
alter table public.user_favorites enable row level security;
alter table public.review_schedules enable row level security;
alter table public.user_daily_activity enable row level security;
alter table public.user_achievements enable row level security;

-- ---------------------------------------------------------------------------
-- Konten publik (dibaca pengguna yang sudah login)
-- ---------------------------------------------------------------------------
grant select on public.course_levels, public.courses, public.chapters, public.units, public.lessons,
  public.kana, public.vocabulary_categories, public.vocabulary, public.grammar_topics, public.kanji,
  public.achievements to authenticated;

create policy course_levels_read on public.course_levels for select to authenticated using (true);
create policy kana_read on public.kana for select to authenticated using (true);
create policy vocab_categories_read on public.vocabulary_categories for select to authenticated using (true);
create policy vocabulary_read on public.vocabulary for select to authenticated using (true);
create policy grammar_read on public.grammar_topics for select to authenticated using (true);
create policy kanji_read on public.kanji for select to authenticated using (true);
create policy achievements_read on public.achievements for select to authenticated using (true);

-- Kursus/pelajaran berstatus draft tidak terlihat oleh pengguna.
create policy courses_read on public.courses for select to authenticated using (status = 'published');
create policy chapters_read on public.chapters for select to authenticated
  using (exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));
create policy units_read on public.units for select to authenticated
  using (exists (select 1 from public.chapters ch join public.courses c on c.id = ch.course_id
                 where ch.id = chapter_id and c.status = 'published'));
create policy lessons_read on public.lessons for select to authenticated
  using (status = 'published' and exists (select 1 from public.courses c where c.id = course_id and c.status = 'published'));

-- Soal: kunci jawaban (answer_key) tidak diberi hak SELECT.
-- Opsi jawaban: TIDAK ada akses langsung sama sekali (kolom position/match_label/is_correct membocorkan jawaban);
-- klien mengambilnya lewat get_lesson_exercises() yang mengacak urutan di server.
grant select (id, lesson_id, type, prompt, prompt_ja, audio_text, position) on public.exercises to authenticated;

create policy exercises_read on public.exercises for select to authenticated
  using (exists (select 1 from public.lessons l where l.id = lesson_id and l.status = 'published'));

-- ---------------------------------------------------------------------------
-- Data pengguna
-- ---------------------------------------------------------------------------
-- Profil: baca milik sendiri; ubah hanya kolom preferensi (bukan XP/streak).
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url, ui_language, proficiency_level, daily_goal_minutes,
              notifications_enabled, theme, timezone, show_on_leaderboard) on public.profiles to authenticated;
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Hanya-baca (ditulis oleh fungsi server).
grant select on public.lesson_attempts, public.user_lesson_progress, public.user_exercise_answers,
  public.review_schedules, public.user_daily_activity, public.user_achievements to authenticated;
create policy attempts_select_own on public.lesson_attempts for select to authenticated using (user_id = (select auth.uid()));
create policy progress_select_own on public.user_lesson_progress for select to authenticated using (user_id = (select auth.uid()));
create policy answers_select_own on public.user_exercise_answers for select to authenticated using (user_id = (select auth.uid()));
create policy reviews_select_own on public.review_schedules for select to authenticated using (user_id = (select auth.uid()));
create policy activity_select_own on public.user_daily_activity for select to authenticated using (user_id = (select auth.uid()));
create policy user_achievements_select_own on public.user_achievements for select to authenticated using (user_id = (select auth.uid()));

-- Boleh ditulis langsung oleh pemilik (tidak memengaruhi XP).
grant select, insert, delete on public.user_enrollments, public.user_vocabulary_progress, public.user_favorites to authenticated;
create policy enrollments_select_own on public.user_enrollments for select to authenticated using (user_id = (select auth.uid()));
create policy enrollments_insert_own on public.user_enrollments for insert to authenticated with check (user_id = (select auth.uid()));
create policy enrollments_delete_own on public.user_enrollments for delete to authenticated using (user_id = (select auth.uid()));
create policy vocab_progress_select_own on public.user_vocabulary_progress for select to authenticated using (user_id = (select auth.uid()));
create policy vocab_progress_insert_own on public.user_vocabulary_progress for insert to authenticated with check (user_id = (select auth.uid()));
create policy vocab_progress_delete_own on public.user_vocabulary_progress for delete to authenticated using (user_id = (select auth.uid()));
create policy favorites_select_own on public.user_favorites for select to authenticated using (user_id = (select auth.uid()));
create policy favorites_insert_own on public.user_favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy favorites_delete_own on public.user_favorites for delete to authenticated using (user_id = (select auth.uid()));
