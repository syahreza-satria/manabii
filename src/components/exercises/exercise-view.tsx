"use client";
import { useMemo, useState } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, useReducedMotion } from "motion/react";
import { NO_VOICE_HINT, speak } from "@/lib/speech";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils/cn";
import { hasOptions, type Draft, type PlayerExercise } from "./types";

interface Props {
  exercise: PlayerExercise;
  disabled: boolean;
  /** label jawaban benar setelah dinilai (untuk menandai pilihan) */
  correctAnswer?: string | null;
  onChange: (draft: Draft | null) => void;
  onSubmit: () => void;
}

const TYPE_LABEL: Record<PlayerExercise["type"], string> = {
  multiple_choice: "Pilihan ganda", translation: "Terjemahan", fill_blank: "Isi bagian kosong", word_arrangement: "Susun kata",
  matching_pairs: "Pasangkan", listening: "Mendengar", character_recognition: "Kenali karakter", reading_comprehension: "Membaca",
};

function Prompt({ exercise }: { exercise: PlayerExercise }) {
  const [noVoice, setNoVoice] = useState(false);
  const passage = exercise.type === "reading_comprehension";
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-primary">{TYPE_LABEL[exercise.type]}</p>
      <h2 className="text-xl font-bold">{exercise.prompt}</h2>
      {exercise.prompt_ja ? (
        <p lang="ja" className={cn("rounded-2xl bg-muted p-5 text-center", passage ? "text-left text-lg leading-loose" : "font-serif-jp text-5xl leading-tight")}>{exercise.prompt_ja}</p>
      ) : null}
      {exercise.type === "listening" && exercise.audio_text ? (
        <div className="flex flex-col items-center gap-2">
          <Button type="button" size="lg" variant="secondary" onClick={() => { setNoVoice(false); speak(exercise.audio_text!, 0.9, () => setNoVoice(true)); }} aria-label="Putar audio soal"><Volume2 /> Putar audio</Button>
          {noVoice ? <p role="status" className="text-center text-sm text-muted-foreground">{NO_VOICE_HINT}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function Choice({ exercise, disabled, correctAnswer, onChange }: Props) {
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState<string | null>(null);
  const correctLabels = (correctAnswer ?? "").split(" / ");
  return (
    <div role="radiogroup" aria-label="Pilihan jawaban" className="grid gap-3 sm:grid-cols-2">
      {exercise.options!.map((o, i) => {
        const isSel = selected === o.id;
        const graded = disabled && correctAnswer != null;
        const isRight = graded && correctLabels.includes(o.label);
        return (
          <motion.button key={o.id} type="button" role="radio" aria-checked={isSel} disabled={disabled}
            initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : i * 0.06, type: "spring", stiffness: 400, damping: 28 }}
            whileHover={reduce || disabled ? undefined : { y: -2 }} whileTap={reduce || disabled ? undefined : { scale: 0.97 }}
            onClick={() => { sfx.tap(); setSelected(o.id); onChange({ option_id: o.id }); }}
            className={cn("flex min-h-14 items-center gap-3 rounded-2xl border-2 bg-card px-4 py-3 text-left font-semibold transition-all",
              !graded && (isSel ? "border-primary bg-sakura/50" : "hover:border-primary/60"),
              graded && isRight && "border-success bg-success/30",
              graded && isSel && !isRight && "border-danger bg-danger/10")}>
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs">{i + 1}</span>
            <span lang={/[぀-ヿ一-鿿]/.test(o.label) ? "ja" : undefined}>{o.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

function TextAnswer({ disabled, onChange, onSubmit }: Props) {
  const [value, setValue] = useState("");
  return (
    <div className="space-y-2">
      <label htmlFor="answer" className="sr-only">Jawaban</label>
      <Input id="answer" lang="ja" autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={disabled} value={value} placeholder="Ketik jawabanmu…" className="h-14 text-center text-xl"
        onChange={(e) => { setValue(e.target.value); onChange(e.target.value.trim() ? { text: e.target.value } : null); }}
        onKeyDown={(e) => { if (e.key === "Enter" && value.trim()) { e.preventDefault(); onSubmit(); } }} />
      <p className="text-center text-xs text-muted-foreground">Boleh kana atau romaji. Spasi dan tanda baca diabaikan.</p>
    </div>
  );
}

function Arrange({ exercise, disabled, onChange }: Props) {
  const tokens = exercise.tokens!;
  const [chosen, setChosen] = useState<number[]>([]);
  const update = (next: number[]) => { sfx.tap(); setChosen(next); onChange(next.length === tokens.length ? { order: next.map((i) => tokens[i]) } : null); };
  return (
    <div className="space-y-4">
      <div aria-label="Kalimatmu" className="flex min-h-16 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed p-3">
        {chosen.length === 0 ? <span className="text-sm text-muted-foreground">Ketuk kata di bawah untuk menyusun kalimat</span> : null}
        {chosen.map((i) => (
          <button key={i} type="button" lang="ja" disabled={disabled} onClick={() => update(chosen.filter((c) => c !== i))}
            className="rounded-xl bg-primary px-4 py-2 text-lg font-semibold text-primary-foreground" aria-label={`Hapus ${tokens[i]}`}>{tokens[i]}</button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {tokens.map((t, i) => (
          <button key={i} type="button" lang="ja" disabled={disabled || chosen.includes(i)} onClick={() => update([...chosen, i])}
            className="rounded-xl border-2 bg-card px-4 py-2 text-lg font-semibold disabled:opacity-30">{t}</button>
        ))}
      </div>
    </div>
  );
}

function Match({ exercise, disabled, onChange }: Props) {
  const left = exercise.left!;
  const right = exercise.right!;
  const [active, setActive] = useState<string | null>(null);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const paired = useMemo(() => new Set(Object.values(pairs)), [pairs]);
  const commit = (next: Record<string, string>) => { sfx.tap(); setPairs(next); onChange(Object.keys(next).length === left.length ? { pairs: next } : null); };
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-2" aria-label="Kiri">
        {left.map((l) => (
          <button key={l} type="button" disabled={disabled} lang="ja" aria-pressed={active === l}
            onClick={() => { if (pairs[l]) { const { [l]: _removed, ...rest } = pairs; void _removed; commit(rest); setActive(l); } else setActive(l); }}
            className={cn("w-full rounded-2xl border-2 px-3 py-3 text-lg font-semibold", active === l ? "border-primary bg-sakura/50" : pairs[l] ? "border-success bg-success/20" : "bg-card")}>
            {l}{pairs[l] ? <span className="block text-sm font-normal text-muted-foreground">= {pairs[l]}</span> : null}
          </button>
        ))}
      </div>
      <div className="space-y-2" aria-label="Kanan">
        {right.map((r) => (
          <button key={r} type="button" disabled={disabled || paired.has(r) || !active} onClick={() => { if (active) { commit({ ...pairs, [active]: r }); setActive(null); } }}
            className="w-full rounded-2xl border-2 bg-card px-3 py-3 text-left font-semibold disabled:opacity-40">{r}</button>
        ))}
      </div>
      <p className="col-span-2 text-center text-xs text-muted-foreground">Pilih item di kiri, lalu pasangannya di kanan. Ketuk pasangan di kiri untuk membatalkan.</p>
    </div>
  );
}

export function ExerciseView(props: Props) {
  const { exercise } = props;
  const body =
    exercise.type === "word_arrangement" ? <Arrange {...props} />
    : exercise.type === "matching_pairs" ? <Match {...props} />
    : hasOptions(exercise) ? <Choice {...props} />
    : <TextAnswer {...props} />;
  return (
    <div className="space-y-6">
      <Prompt exercise={exercise} />
      {body}
    </div>
  );
}
