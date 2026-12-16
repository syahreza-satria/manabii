"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, Clock, Trophy, XCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Confetti, ComboBadge, CountUp, LevelUp, Stars, StreakUp, starsFor } from "@/components/exercises/celebration";
import { ExerciseView } from "@/components/exercises/exercise-view";
import type { Draft, PlayerExercise } from "@/components/exercises/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { leveledUp, levelFromXp } from "@/lib/learning/level";
import { streakIncreased } from "@/lib/learning/streak";
import { sfx } from "@/lib/sfx";
import { formatDuration } from "@/lib/utils/date";
import type { AnswerResult, LessonOutcome } from "@/types/db";
import { finishAttemptAction, startAttemptAction, submitAnswerAction } from "./actions";

interface LessonInfo {
  id: string; title: string; summary: string; objectives: string[]; kind: "lesson" | "mock_exam"; xp_reward: number;
  time_limit_seconds: number | null; courseSlug: string; courseTitle: string;
}
interface LogEntry { exercise: PlayerExercise; result: AnswerResult }

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function LessonPlayer({ lesson, exercises }: { lesson: LessonInfo; exercises: PlayerExercise[] }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [summary, setSummary] = useState<LessonOutcome | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const startedAt = useRef(0);
  const streakBefore = useRef<number | null>(null);
  const [streakFrom, setStreakFrom] = useState<number | null>(null);
  const xpBefore = useRef<number | null>(null);
  const [xpFrom, setXpFrom] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(lesson.time_limit_seconds ?? 0);
  const finishing = useRef(false);
  const exercise = exercises[index];
  let combo = 0;
  for (let i = log.length - 1; i >= 0 && log[i].result.is_correct; i--) combo++;

  const finish = useCallback(async (id: string) => {
    const res = await finishAttemptAction(id, (Date.now() - startedAt.current) / 1000);
    if (res.ok) { setSummary(res.data); setPhase("done"); if (res.data.passed) sfx.complete(); else sfx.fail(); const lv = leveledUp(xpBefore.current, res.data.total_xp); if (lv) window.setTimeout(() => sfx.levelUp(), 1200); if (streakIncreased(streakBefore.current, res.data.streak)) window.setTimeout(() => sfx.streak(), lv ? 2600 : 1400); } else setError(res.error);
  }, []);

  // Ujian tiruan: waktu habis → soal yang belum dijawab dihitung salah, lalu selesai otomatis.
  useEffect(() => {
    if (phase !== "play" || !lesson.time_limit_seconds) return;
    const t = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(t);
  }, [phase, lesson.time_limit_seconds]);

  useEffect(() => {
    if (phase !== "play" || !lesson.time_limit_seconds || remaining > 0 || finishing.current || !attemptId) return;
    finishing.current = true;
    (async () => {
      const answered = new Set(log.map((l) => l.exercise.id));
      const entries: LogEntry[] = [...log];
      for (const ex of exercises) {
        if (answered.has(ex.id)) continue;
        const r = await submitAnswerAction(attemptId, ex.id, { text: "" });
        if (r.ok) entries.push({ exercise: ex, result: r.data });
      }
      setLog(entries);
      await finish(attemptId);
    })();
  }, [remaining, phase, lesson.time_limit_seconds, attemptId, log, exercises, finish]);

  const start = () => startTransition(async () => {
    setError(null);
    const res = await startAttemptAction(lesson.id);
    if (!res.ok) return setError(res.error);
    startedAt.current = Date.now();
    streakBefore.current = res.data.streak;
    setStreakFrom(res.data.streak);
    xpBefore.current = res.data.totalXp;
    setXpFrom(res.data.totalXp);
    setAttemptId(res.data.attemptId);
    setPhase("play");
  });

  const check = () => startTransition(async () => {
    if (!attemptId || !draft || result) return;
    setError(null);
    const res = await submitAnswerAction(attemptId, exercise.id, draft);
    if (!res.ok) return setError(res.error);
    setResult(res.data);
    if (res.data.is_correct) sfx.correct(combo + 1); else sfx.wrong();
    setLog((l) => [...l, { exercise, result: res.data }]);
  });

  const next = () => {
    if (index + 1 < exercises.length) { setIndex(index + 1); setDraft(null); setResult(null); return; }
    if (attemptId && !finishing.current) { finishing.current = true; startTransition(async () => { await finish(attemptId); finishing.current = false; }); }
  };

  if (phase === "intro") {
    return (
      <Card className="mx-auto max-w-xl space-y-5 p-8">
        <Badge variant="sakura">{lesson.courseTitle}</Badge>
        <h1 className="text-3xl font-extrabold">{lesson.title}</h1>
        <p className="text-muted-foreground">{lesson.summary}</p>
        <div>
          <h2 className="mb-2 font-bold">Tujuan belajar</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">{lesson.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        </div>
        <p className="text-sm text-muted-foreground">
          {exercises.length} soal · hingga +{lesson.xp_reward + exercises.length * 2} XP (XP kelulusan hanya diberikan sekali per pelajaran)
          {lesson.time_limit_seconds ? ` · batas waktu ${formatDuration(lesson.time_limit_seconds)}` : ""}
        </p>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        <div className="flex gap-3">
          <Button size="lg" onClick={start} disabled={pending || exercises.length === 0}>{pending ? "Menyiapkan…" : "Mulai"}</Button>
          <Button size="lg" variant="outline" asChild><Link href={`/learn/${lesson.courseSlug}`}>Kembali</Link></Button>
        </div>
        {exercises.length === 0 ? <p className="text-sm text-danger">Pelajaran ini belum memiliki soal.</p> : null}
      </Card>
    );
  }

  if (phase === "done" && summary) {
    const wrong = log.filter((l) => !l.result.is_correct);
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        {summary.passed ? <Confetti /> : null}
        <Card className="space-y-5 p-8 text-center">
          <motion.div initial={reduce ? false : { scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10 }}>
            <Trophy className="mx-auto size-14 text-brand" aria-hidden="true" />
          </motion.div>
          <Stars earned={starsFor(summary.accuracy, summary.passed)} />
          <h1 className="text-3xl font-extrabold">{summary.passed ? "Pelajaran selesai！" : "Belum lulus, coba lagi！"}</h1>
          <p className="text-muted-foreground">{summary.passed ? (summary.first_completion ? "Kerja bagus! XP sudah ditambahkan." : "Kamu sudah pernah menyelesaikan ini, jadi tidak ada XP tambahan.") : "Butuh akurasi minimal 60% untuk lulus."}</p>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[{ k: "XP diperoleh", v: <CountUp to={summary.xp} prefix="+" /> }, { k: "Akurasi", v: <CountUp to={Math.round(summary.accuracy)} suffix="%" /> }, { k: "Benar / salah", v: `${summary.correct} / ${summary.total - summary.correct}` }, { k: "Waktu", v: formatDuration(summary.seconds) }].map(({ k, v }, i) => (
              <motion.div key={k} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.6 + i * 0.12 }} className="rounded-2xl bg-muted p-3"><dd className="text-2xl font-extrabold">{v}</dd><dt className="text-xs text-muted-foreground">{k}</dt></motion.div>
            ))}
          </dl>
          {xpFrom != null && summary.total_xp != null && leveledUp(xpFrom, summary.total_xp) ? <LevelUp from={levelFromXp(xpFrom).level} to={levelFromXp(summary.total_xp).level} /> : null}
          {streakFrom != null && summary.streak != null && streakIncreased(streakFrom, summary.streak) ? <StreakUp from={streakFrom} to={summary.streak} /> : null}
          {summary.achievements.length ? <p className="rounded-2xl bg-sakura p-3 font-semibold text-sakura-foreground">Pencapaian baru: {summary.achievements.join(", ")}</p> : null}
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild><Link href={`/learn/${lesson.courseSlug}`}>Kembali ke jalur</Link></Button>
            <Button variant="outline" onClick={() => window.location.reload()}>Ulangi pelajaran</Button>
          </div>
        </Card>
        {wrong.length ? (
          <section aria-labelledby="rev">
            <h2 id="rev" className="mb-3 text-xl font-bold">Tinjau jawaban yang salah</h2>
            <ul className="space-y-3">
              {wrong.map(({ exercise: ex, result: r }) => (
                <li key={ex.id} className="rounded-2xl border bg-card p-4">
                  <p className="font-semibold">{ex.prompt}</p>
                  {ex.prompt_ja ? <p lang="ja" className="my-1 text-lg">{ex.prompt_ja}</p> : null}
                  <p className="text-sm"><span className="text-muted-foreground">Jawaban benar:</span> <strong lang="ja">{r.correct_answer}</strong></p>
                  {r.explanation ? <p className="mt-1 text-sm text-muted-foreground">{r.explanation}</p> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    );
  }

  const progress = ((index + (result ? 1 : 0)) / exercises.length) * 100;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Button asChild variant="ghost" size="sm"><Link href={`/learn/${lesson.courseSlug}`} aria-label="Keluar dari pelajaran">✕</Link></Button>
        <Progress value={progress} className="flex-1" aria-label={`Soal ${index + 1} dari ${exercises.length}`} />
        <span className="text-sm font-semibold tabular-nums">{index + 1}/{exercises.length}</span>
        <ComboBadge combo={combo} />
        {lesson.time_limit_seconds ? <span className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${remaining < 60 ? "text-danger" : ""}`} role="timer"><Clock className="size-4" aria-hidden="true" />{clock(remaining)}</span> : null}
      </div>

      <motion.div key={exercise.id} initial={reduce ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
        <motion.div
          animate={reduce || !result ? { x: 0, scale: 1 } : result.is_correct ? { scale: [1, 1.025, 1] } : { x: [0, -10, 10, -8, 8, -4, 4, 0] }}
          transition={{ duration: result?.is_correct ? 0.3 : 0.45 }}>
        <Card className="p-6 sm:p-8">
          <ExerciseView key={exercise.id} exercise={exercise} disabled={!!result || pending} correctAnswer={result?.correct_answer} onChange={setDraft} onSubmit={check} />
        </Card>
        </motion.div>
      </motion.div>

      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}

      {result ? (
        <motion.div role="status" aria-live="polite" initial={reduce ? false : { opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 380, damping: 26 }}
          className={`rounded-3xl p-5 ${result.is_correct ? "bg-success/40" : "bg-danger/10"}`}>
          <p className="flex items-center gap-2 text-lg font-extrabold">
            {result.is_correct ? <><motion.span initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}><CheckCircle2 className="size-6" aria-hidden="true" /></motion.span> {combo >= 3 ? `Benar beruntun ×${combo}！` : "Benar！"}</> : <><XCircle className="size-6 text-danger" aria-hidden="true" /> Kurang tepat</>}
          </p>
          {!result.is_correct && result.correct_answer ? <p className="mt-1">Jawaban benar: <strong lang="ja">{result.correct_answer}</strong></p> : null}
          {result.explanation ? <p className="mt-1 text-sm">{result.explanation}</p> : null}
          <Button className="mt-4 w-full" size="lg" onClick={next} disabled={pending} autoFocus>{index + 1 === exercises.length ? "Lihat hasil" : "Lanjut"}</Button>
        </motion.div>
      ) : (
        <Button className="w-full" size="lg" disabled={!draft || pending} onClick={check}>{pending ? "Memeriksa…" : "Periksa"}</Button>
      )}
    </div>
  );
}
