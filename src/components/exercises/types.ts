import type { ExerciseType } from "@/types/db";

/** Soal untuk pemain (hasil get_lesson_exercises): tanpa kunci jawaban, urutan, atau pasangan. */
export interface PlayerExercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  prompt_ja?: string;
  audio_text?: string;
  options?: { id: string; label: string }[];
  tokens?: string[];
  left?: string[];
  right?: string[];
}
/** Jawaban dalam format yang diterima check_answer(). */
export type Draft = { option_id?: string; text?: string; order?: string[]; pairs?: Record<string, string> };

export const hasOptions = (e: PlayerExercise) => !!e.options?.length;
