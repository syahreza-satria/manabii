-- Logika sisi-server (SECURITY DEFINER). Semua fungsi yang dipanggil klien memakai auth.uid(), bukan parameter user.
-- Fungsi internal (touch_activity, check_achievements) tidak diberi hak EXECUTE ke klien.

-- ---------------------------------------------------------------------------
-- Profil otomatis saat registrasi
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''),
                  nullif(new.raw_user_meta_data ->> 'full_name', ''),
                  split_part(new.email, '@', 1), 'Pelajar'), 60),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Tanggal "hari ini" menurut zona waktu pengguna.
create or replace function public.user_today(p_user uuid) returns date
language sql stable security definer set search_path = public as $$
  select (now() at time zone coalesce((select timezone from public.profiles where id = p_user), 'UTC'))::date;
$$;

-- ---------------------------------------------------------------------------
-- Aktivitas harian, XP, streak (internal)
-- ---------------------------------------------------------------------------
create or replace function public.touch_activity(
  p_user uuid, p_xp integer, p_seconds integer, p_lessons integer,
  p_ex_total integer, p_ex_correct integer, p_reviews integer
) returns integer  -- mengembalikan XP bonus streak yang ditambahkan
language plpgsql security definer set search_path = public as $$
declare
  today date := public.user_today(p_user);
  prof public.profiles;
  bonus integer := 0;
begin
  select * into prof from public.profiles where id = p_user for update;

  if prof.last_active_date is distinct from today then
    if prof.last_active_date = today - 1 then
      prof.current_streak := prof.current_streak + 1;
      bonus := least(prof.current_streak, 10);   -- bonus XP menjaga streak (sekali per hari)
    else
      prof.current_streak := 1;
    end if;
    prof.longest_streak := greatest(prof.longest_streak, prof.current_streak);
  end if;

  update public.profiles
     set total_xp = total_xp + p_xp + bonus,
         current_streak = prof.current_streak,
         longest_streak = prof.longest_streak,
         last_active_date = today
   where id = p_user;

  insert into public.user_daily_activity as a
    (user_id, activity_date, xp, seconds, lessons_completed, exercises_total, exercises_correct, reviews)
  values (p_user, today, p_xp + bonus, p_seconds, p_lessons, p_ex_total, p_ex_correct, p_reviews)
  on conflict (user_id, activity_date) do update
    set xp = a.xp + excluded.xp,
        seconds = a.seconds + excluded.seconds,
        lessons_completed = a.lessons_completed + excluded.lessons_completed,
        exercises_total = a.exercises_total + excluded.exercises_total,
        exercises_correct = a.exercises_correct + excluded.exercises_correct,
        reviews = a.reviews + excluded.reviews;
  return bonus;
end;
$$;

-- ---------------------------------------------------------------------------
-- Pencapaian (internal). Mengembalikan nama pencapaian yang baru terbuka.
-- ---------------------------------------------------------------------------
create or replace function public.check_achievements(p_user uuid) returns text[]
language plpgsql security definer set search_path = public as $$
declare
  a public.achievements;
  ok boolean;
  unlocked text[] := '{}';
  got uuid;
begin
  for a in select * from public.achievements loop
    ok := case a.code
      when 'first_lesson' then exists (select 1 from public.user_lesson_progress where user_id = p_user and completed_at is not null)
      when 'first_50_words' then (select count(*) from public.user_vocabulary_progress where user_id = p_user) >= 50
      when 'streak_7' then (select longest_streak from public.profiles where id = p_user) >= 7
      when 'hiragana_master' then public.course_completed(p_user, 'hiragana')
      when 'katakana_master' then public.course_completed(p_user, 'katakana')
      when 'first_jlpt_test' then exists (
        select 1 from public.lesson_attempts la join public.lessons l on l.id = la.lesson_id
        where la.user_id = p_user and la.finished_at is not null and l.kind = 'mock_exam')
      else false
    end;
    if ok then
      insert into public.user_achievements (user_id, achievement_id) values (p_user, a.id)
        on conflict do nothing returning id into got;
      if got is not null then
        unlocked := unlocked || a.name;
        if a.xp_reward > 0 then
          update public.profiles set total_xp = total_xp + a.xp_reward where id = p_user;
          update public.user_daily_activity set xp = xp + a.xp_reward
            where user_id = p_user and activity_date = public.user_today(p_user);
        end if;
      end if;
      got := null;
    end if;
  end loop;
  return unlocked;
end;
$$;

create or replace function public.course_completed(p_user uuid, p_course_slug text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(bool_and(p.completed_at is not null), false)
    from public.lessons l
    join public.courses c on c.id = l.course_id and c.slug = p_course_slug
    left join public.user_lesson_progress p on p.lesson_id = l.id and p.user_id = p_user
   where l.status = 'published' and l.kind = 'lesson'
$$;

-- ---------------------------------------------------------------------------
-- Pelajaran: mulai, jawab, selesai
-- ---------------------------------------------------------------------------
create or replace function public.start_lesson_attempt(p_lesson_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  les public.lessons;
  attempt uuid;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select l.* into les from public.lessons l join public.courses c on c.id = l.course_id
   where l.id = p_lesson_id and l.status = 'published' and c.status = 'published';
  if not found then raise exception 'lesson not found' using errcode = 'P0002'; end if;

  insert into public.user_enrollments (user_id, course_id) values (uid, les.course_id) on conflict do nothing;
  insert into public.lesson_attempts (user_id, lesson_id) values (uid, p_lesson_id) returning id into attempt;
  return attempt;
end;
$$;

-- Soal untuk pemain: opsi diacak di server, tanpa kunci/urutan/pasangan.
create or replace function public.get_lesson_exercises(p_lesson_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if not exists (select 1 from public.lessons l join public.courses c on c.id = l.course_id
                  where l.id = p_lesson_id and l.status = 'published' and c.status = 'published') then
    raise exception 'lesson not found' using errcode = 'P0002';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id', e.id, 'type', e.type, 'prompt', e.prompt, 'prompt_ja', e.prompt_ja, 'audio_text', e.audio_text,
      'options', case when e.type not in ('word_arrangement', 'matching_pairs') then
          (select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by random()) from public.exercise_options o where o.exercise_id = e.id) end,
      'tokens', case when e.type = 'word_arrangement' then
          (select jsonb_agg(o.label order by random()) from public.exercise_options o where o.exercise_id = e.id) end,
      'left', case when e.type = 'matching_pairs' then
          (select jsonb_agg(o.label order by random()) from public.exercise_options o where o.exercise_id = e.id) end,
      'right', case when e.type = 'matching_pairs' then
          (select jsonb_agg(o.match_label order by random()) from public.exercise_options o where o.exercise_id = e.id) end
    )) order by e.position)
    from public.exercises e where e.lesson_id = p_lesson_id), '[]'::jsonb);
end;
$$;

create or replace function public.normalize_answer(p text) returns text
language sql immutable as $$
  select regexp_replace(lower(btrim(coalesce(p, ''))), '[[:space:]。、．，.,!?！？]+', '', 'g')
$$;

create or replace function public.check_answer(p_attempt_id uuid, p_exercise_id uuid, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  att public.lesson_attempts;
  ex public.exercises;
  has_options boolean;
  correct boolean := false;
  display text;
  prior public.user_exercise_answers;
  expected text[];
  given text[];
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into att from public.lesson_attempts where id = p_attempt_id and user_id = uid;
  if not found then raise exception 'attempt not found' using errcode = 'P0002'; end if;
  if att.finished_at is not null then raise exception 'attempt already finished' using errcode = 'P0001'; end if;
  select * into ex from public.exercises where id = p_exercise_id and lesson_id = att.lesson_id;
  if not found then raise exception 'exercise not in lesson' using errcode = 'P0002'; end if;

  select exists (select 1 from public.exercise_options where exercise_id = ex.id) into has_options;

  -- tampilan jawaban benar (dipakai untuk umpan balik)
  if ex.type = 'word_arrangement' then
    select string_agg(label, ' ' order by position) into display from public.exercise_options where exercise_id = ex.id;
  elsif ex.type = 'matching_pairs' then
    select string_agg(label || ' = ' || match_label, '; ' order by position) into display from public.exercise_options where exercise_id = ex.id;
  elsif has_options then
    select string_agg(label, ' / ') into display from public.exercise_options where exercise_id = ex.id and is_correct;
  else
    select string_agg(v, ' / ') into display from jsonb_array_elements_text(coalesce(ex.answer_key -> 'accepted', '[]'::jsonb)) v;
  end if;

  -- jawaban pertama yang dihitung; pengiriman ulang mengembalikan hasil yang sama
  select * into prior from public.user_exercise_answers where attempt_id = att.id and exercise_id = ex.id;
  if found then
    return jsonb_build_object('is_correct', prior.is_correct, 'correct_answer', display, 'explanation', ex.explanation);
  end if;

  if ex.type = 'word_arrangement' then
    select array_agg(label order by position) into expected from public.exercise_options where exercise_id = ex.id;
    select array_agg(x order by ord) into given from jsonb_array_elements_text(coalesce(p_answer -> 'order', '[]'::jsonb)) with ordinality t(x, ord);
    correct := given is not distinct from expected;
  elsif ex.type = 'matching_pairs' then
    correct := (select count(*) from public.exercise_options where exercise_id = ex.id)
               = (select count(*) from public.exercise_options o
                   where o.exercise_id = ex.id and (p_answer -> 'pairs') ->> o.label = o.match_label)
              and (select count(*) from jsonb_object_keys(coalesce(p_answer -> 'pairs', '{}'::jsonb))) = (select count(*) from public.exercise_options where exercise_id = ex.id);
  elsif has_options then
    correct := coalesce((select o.is_correct from public.exercise_options o
                          where o.exercise_id = ex.id and o.id::text = p_answer ->> 'option_id'), false);
  else
    correct := exists (
      select 1 from jsonb_array_elements_text(coalesce(ex.answer_key -> 'accepted', '[]'::jsonb)) v
       where public.normalize_answer(v) = public.normalize_answer(p_answer ->> 'text')
         and public.normalize_answer(p_answer ->> 'text') <> '');
  end if;

  insert into public.user_exercise_answers (user_id, attempt_id, exercise_id, answer, is_correct)
  values (uid, att.id, ex.id, p_answer, correct);

  return jsonb_build_object('is_correct', correct, 'correct_answer', display, 'explanation', ex.explanation);
end;
$$;

create or replace function public.finish_lesson_attempt(p_attempt_id uuid, p_seconds integer default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  att public.lesson_attempts;
  les public.lessons;
  prog public.user_lesson_progress;
  total integer;
  answered integer;
  correct integer;
  accuracy numeric;
  elapsed integer;
  secs integer;
  passed boolean;
  first_completion boolean := false;
  xp integer := 0;
  bonus integer := 0;
  new_achievements text[];
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into att from public.lesson_attempts where id = p_attempt_id and user_id = uid for update;
  if not found then raise exception 'attempt not found' using errcode = 'P0002'; end if;
  select * into les from public.lessons where id = att.lesson_id;

  -- idempoten: percobaan yang sudah selesai mengembalikan hasil tersimpan, tanpa XP baru
  if att.finished_at is not null then
    return jsonb_build_object('xp', att.xp_awarded, 'accuracy', round(100.0 * att.correct_exercises / greatest(att.total_exercises, 1), 1),
      'correct', att.correct_exercises, 'total', att.total_exercises, 'seconds', att.seconds_spent,
      'passed', att.correct_exercises * 100 >= att.total_exercises * 60, 'first_completion', false, 'achievements', '[]'::jsonb);
  end if;

  select count(*) into total from public.exercises where lesson_id = att.lesson_id;
  select count(*), count(*) filter (where is_correct) into answered, correct
    from public.user_exercise_answers where attempt_id = att.id;
  if total = 0 or answered < total then raise exception 'attempt incomplete' using errcode = 'P0001'; end if;

  accuracy := round(100.0 * correct / total, 1);
  passed := accuracy >= 60;
  elapsed := greatest(0, extract(epoch from (now() - att.started_at))::integer);
  secs := least(coalesce(p_seconds, elapsed), elapsed, 7200);   -- tidak boleh melebihi waktu nyata

  -- baris progres dikunci oleh upsert: selesai paralel diserialisasi di sini
  insert into public.user_lesson_progress as p (user_id, lesson_id, attempts, best_accuracy)
  values (uid, att.lesson_id, 1, accuracy)
  on conflict (user_id, lesson_id) do update
    set attempts = p.attempts + 1, best_accuracy = greatest(coalesce(p.best_accuracy, 0), excluded.best_accuracy);
  select * into prog from public.user_lesson_progress where user_id = uid and lesson_id = att.lesson_id for update;

  if passed and prog.xp_awarded_at is null then
    xp := les.xp_reward + correct * 2;       -- XP kelulusan hanya SEKALI per pelajaran
    first_completion := true;
    update public.user_lesson_progress set completed_at = now(), xp_awarded_at = now() where id = prog.id;
  elsif passed and prog.completed_at is null then
    update public.user_lesson_progress set completed_at = now() where id = prog.id;
  end if;

  update public.lesson_attempts
     set finished_at = now(), total_exercises = total, correct_exercises = correct, seconds_spent = secs, xp_awarded = xp
   where id = att.id;

  bonus := public.touch_activity(uid, xp, secs, case when first_completion then 1 else 0 end, total, correct, 0);
  new_achievements := public.check_achievements(uid);

  return jsonb_build_object('xp', xp + bonus, 'accuracy', accuracy, 'correct', correct, 'total', total,
    'seconds', secs, 'passed', passed, 'first_completion', first_completion, 'achievements', to_jsonb(new_achievements));
end;
$$;

-- ---------------------------------------------------------------------------
-- Review berjarak (SM-2 sederhana)
-- ---------------------------------------------------------------------------
create or replace function public.add_to_review(p_item_type public.item_type, p_item_ids uuid[]) returns integer
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  n integer;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if p_item_type not in ('vocabulary', 'kanji') then raise exception 'unsupported item type'; end if;
  if cardinality(p_item_ids) > 200 then raise exception 'too many items'; end if;

  insert into public.review_schedules (user_id, item_type, item_id, due_date)
  select uid, p_item_type, i, public.user_today(uid)
    from unnest(p_item_ids) i
   where (p_item_type = 'vocabulary' and exists (select 1 from public.vocabulary v where v.id = i))
      or (p_item_type = 'kanji' and exists (select 1 from public.kanji k where k.id = i))
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- p_grade: 0 Lupa, 1 Sulit, 2 Bisa, 3 Mudah
create or replace function public.grade_review(p_item_type public.item_type, p_item_id uuid, p_grade integer, p_seconds integer default 0)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date;
  s public.review_schedules;
  reviews_today integer;
  xp integer := 0;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if p_grade not between 0 and 3 then raise exception 'invalid grade'; end if;
  today := public.user_today(uid);

  insert into public.review_schedules (user_id, item_type, item_id, due_date)
  values (uid, p_item_type, p_item_id, today) on conflict do nothing;
  select * into s from public.review_schedules
   where user_id = uid and item_type = p_item_type and item_id = p_item_id for update;

  if p_grade = 0 then
    s.repetitions := 0; s.interval_days := 0; s.ease := greatest(1.3, s.ease - 0.2);
  elsif p_grade = 1 then
    s.interval_days := greatest(1, round(s.interval_days * 1.2)::integer); s.ease := greatest(1.3, s.ease - 0.15);
  else
    s.repetitions := s.repetitions + 1;
    s.interval_days := case when s.repetitions = 1 then 1 when s.repetitions = 2 then 3
                            else round(s.interval_days * s.ease)::integer end;
    if p_grade = 3 then
      s.interval_days := round(s.interval_days * 1.3)::integer; s.ease := s.ease + 0.15;
    end if;
  end if;

  update public.review_schedules
     set ease = s.ease, interval_days = s.interval_days, repetitions = s.repetitions,
         due_date = today + s.interval_days, last_reviewed_at = now()
   where id = s.id;

  -- 1 XP per review, maksimal 50 review berhadiah per hari
  select coalesce(reviews, 0) into reviews_today from public.user_daily_activity where user_id = uid and activity_date = today;
  if coalesce(reviews_today, 0) < 50 then xp := 1; end if;
  perform public.touch_activity(uid, xp, least(greatest(coalesce(p_seconds, 0), 0), 120), 0, 0, 0, 1);

  return jsonb_build_object('interval_days', s.interval_days, 'due_date', today + s.interval_days, 'xp', xp);
end;
$$;

-- ---------------------------------------------------------------------------
-- Papan peringkat mingguan/bulanan (hanya nama tampilan + XP; hormati opt-out)
-- ---------------------------------------------------------------------------
create or replace function public.get_leaderboard(p_period text default 'weekly')
returns table (rank bigint, display_name text, xp bigint, is_me boolean)
language sql stable security definer set search_path = public as $$
  with window_start as (
    select case p_period
             when 'monthly' then date_trunc('month', current_date)::date
             when 'weekly' then date_trunc('week', current_date)::date
             else date '1970-01-01' end as d
  ), totals as (
    select p.id, p.display_name, coalesce(sum(a.xp), 0)::bigint as xp
      from public.profiles p
      left join public.user_daily_activity a on a.user_id = p.id and a.activity_date >= (select d from window_start)
     where p.show_on_leaderboard or p.id = auth.uid()
     group by p.id, p.display_name
    having coalesce(sum(a.xp), 0) > 0
  ), ranked as (
    select rank() over (order by xp desc) as rnk, display_name, xp, id = auth.uid() as me from totals
  )
  select rnk, display_name, xp, me from ranked where rnk <= 20 or me order by rnk, display_name
$$;

-- Dipanggil setelah aksi yang tidak melewati pelajaran (mis. menandai kosakata dipelajari).
create or replace function public.refresh_my_achievements() returns text[]
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  return public.check_achievements(auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak eksekusi
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.start_lesson_attempt(uuid),
  public.get_lesson_exercises(uuid),
  public.check_answer(uuid, uuid, jsonb),
  public.finish_lesson_attempt(uuid, integer),
  public.add_to_review(public.item_type, uuid[]),
  public.grade_review(public.item_type, uuid, integer, integer),
  public.get_leaderboard(text),
  public.refresh_my_achievements()
to authenticated;
