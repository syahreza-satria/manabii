// Tipe baris tabel (ditulis tangan; ganti dengan `supabase gen types typescript` bila memakai CLI).
export type ExerciseType =
  | "multiple_choice" | "translation" | "fill_blank" | "word_arrangement"
  | "matching_pairs" | "listening" | "character_recognition" | "reading_comprehension";

export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  ui_language: "id" | "en";
  proficiency_level: string;
  daily_goal_minutes: number;
  notifications_enabled: boolean;
  theme: "system" | "light" | "dark";
  timezone: string;
  show_on_leaderboard: boolean;
  total_xp: number;
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
}

export interface Course {
  id: string; slug: string; title: string; title_ja: string | null; description: string;
  kind: "writing" | "fundamentals" | "jlpt"; position: number;
}
export interface Lesson {
  id: string; unit_id: string; course_id: string; slug: string; title: string; summary: string;
  objectives: string[]; kind: "lesson" | "mock_exam"; xp_reward: number; time_limit_seconds: number | null; position: number;
}
export interface Exercise {
  id: string; lesson_id: string; type: ExerciseType; prompt: string; prompt_ja: string | null; audio_text: string | null; position: number;
}
export interface ExerciseOption { id: string; exercise_id: string; label: string; match_label: string | null; position: number }
export interface PlayableExercise extends Exercise { options: ExerciseOption[] }

export interface Vocabulary {
  id: string; word: string; reading: string; romaji: string; meaning_id: string; meaning_en: string | null;
  category_id: string; level_id: string; example_ja: string | null; example_id: string | null; example_en: string | null;
}
export interface VocabularyCategory { id: string; slug: string; name_id: string; name_en: string; position: number }
export interface GrammarTopic {
  id: string; slug: string; category: string; pattern: string; title: string; explanation: string;
  examples: { jp: string; id: string; en?: string }[];
  practice: { prompt: string; answer: string; choices: string[] }[];
  related_slugs: string[]; position: number;
}
export interface Kanji {
  id: string; char: string; meaning_id: string; meaning_en: string | null; onyomi: string[]; kunyomi: string[];
  stroke_count: number; stroke_paths: string[]; examples: { word: string; reading: string; meaning: string }[];
}
export interface Kana { id: string; script: "hiragana" | "katakana"; char: string; romaji: string; kana_group: string; row_key: string; position: number; example_word: string | null; example_romaji: string | null; example_meaning: string | null }
export interface Achievement { id: string; code: string; name: string; description: string; icon: string; xp_reward: number }
export interface DailyActivity { activity_date: string; xp: number; seconds: number; lessons_completed: number; exercises_total: number; exercises_correct: number; reviews: number }

export interface AnswerResult { is_correct: boolean; correct_answer: string | null; explanation: string }
export type LessonOutcome = LessonResult & { streak: number | null; total_xp: number | null };
export interface LessonResult { xp: number; accuracy: number; correct: number; total: number; seconds: number; passed: boolean; first_completion: boolean; achievements: string[] }
