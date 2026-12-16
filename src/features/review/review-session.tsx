"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ComboBadge, Confetti, CountUp, LevelUp, StreakUp } from "@/components/exercises/celebration";
import { Progress } from "@/components/ui/progress";
import { FlipCard } from "@/components/vocabulary/flip-card";
import { Furigana } from "@/components/vocabulary/furigana";
import { SpeakButton } from "@/components/vocabulary/speak-button";
import { leveledUp, levelFromXp } from "@/lib/learning/level";
import { streakIncreased } from "@/lib/learning/streak";
import { sfx } from "@/lib/sfx";
import { finishReviewAction, gradeReviewAction } from "./actions";

export interface ReviewCard {
  itemType: "vocabulary" | "kanji"; itemId: string;
  front: string; reading?: string; back: string; detail?: string; speak: string;
}
const GRADES = [["Lupa", 0], ["Sulit", 1], ["Bisa", 2], ["Mudah", 3]] as const;

export function ReviewSession({ cards, streak, totalXp }: { cards: ReviewCard[]; streak: number; totalXp: number }) {
  const [queue, setQueue] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [xp, setXp] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const [combo, setCombo] = useState(0);
  const [gain, setGain] = useState<{ n: number; xp: number } | null>(null);
  const total = cards.length;
  const knownStreak = useRef(streak);
  const [streakUp, setStreakUp] = useState<{ from: number; to: number } | null>(null);
  const knownXp = useRef(totalXp);
  const [levelUp, setLevelUp] = useState<{ from: number; to: number } | null>(null);
  const [pending, start] = useTransition();
  const shownAt = useRef(0);
  const card = queue[0];
  const flip = useCallback(() => { sfx.flip(); setFlipped((f) => !f); }, []);

  useEffect(() => { shownAt.current = Date.now(); }, [card?.itemId, queue.length]);

  const grade = useCallback((value: number) => {
    if (!card || !flipped || pending) return;
    start(async () => {
      setError(null);
      const r = await gradeReviewAction({ itemType: card.itemType, itemId: card.itemId, grade: value, seconds: (Date.now() - shownAt.current) / 1000 });
      if (!r.ok) return setError(r.error);
      setXp((x) => x + r.xp);
      if (value === 0) sfx.wrong(); else sfx.correct(combo + 1);
      setCombo((c) => (value === 0 ? 0 : c + 1));
      if (streakIncreased(knownStreak.current, r.streak)) {
        setStreakUp({ from: knownStreak.current, to: r.streak! });
        sfx.streak();
        window.setTimeout(() => setStreakUp(null), 3500);
      }
      if (r.streak != null) knownStreak.current = r.streak;
      if (leveledUp(knownXp.current, r.totalXp)) {
        setLevelUp({ from: levelFromXp(knownXp.current).level, to: levelFromXp(r.totalXp!).level });
        sfx.levelUp();
        window.setTimeout(() => setLevelUp(null), 4500);
      }
      if (r.totalXp != null) knownXp.current = r.totalXp;
      if (r.xp > 0) setGain((g) => ({ n: (g?.n ?? 0) + 1, xp: r.xp }));
      setQueue((q) => { const [head, ...rest] = q; return value === 0 ? [...rest.slice(0, 3), head, ...rest.slice(3)] : rest; });
      if (value !== 0) setDone((d) => d + 1);
      setFlipped(false);
    });
  }, [card, flipped, pending, combo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " " && !(e.target as HTMLElement).closest("button, a, input")) { e.preventDefault(); flip(); }
      else if (/^[1-4]$/.test(e.key)) grade(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [grade, flip]);

  useEffect(() => { if (!card && done > 0) { sfx.complete(); void finishReviewAction(); } }, [card, done]);

  if (!card) {
    return (
      <Card className="space-y-3 p-10 text-center">
        {done > 0 ? <Confetti /> : null}
        <motion.div initial={reduce ? false : { scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10 }}>
          <Trophy className="mx-auto size-12 text-brand" aria-hidden="true" />
        </motion.div>
        <p lang="ja" className="font-serif-jp text-5xl text-brand">済</p>
        <h2 className="text-2xl font-extrabold">Sesi review selesai！</h2>
        <p className="text-muted-foreground">{done} kartu ditinjau · <CountUp to={xp} prefix="+" suffix=" XP" /></p>
        <Button asChild><Link href="/dashboard">Kembali ke dashboard</Link></Button>
      </Card>
    );
  }
  return (
    <div className="mx-auto max-w-xl space-y-5">
      {levelUp || streakUp ? (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex flex-col items-center gap-3 px-4">
          {levelUp ? <LevelUp from={levelUp.from} to={levelUp.to} delay={0.05} /> : null}
          {streakUp ? <StreakUp from={streakUp.from} to={streakUp.to} delay={0.05} /> : null}
        </div>
      ) : null}
      <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
        <span>Sisa {queue.length} kartu · {done} selesai</span>
        <ComboBadge combo={combo} />
      </div>
      <Progress value={total ? (done / total) * 100 : 0} aria-label={`${done} dari ${total} kartu selesai`} />
      <motion.div key={`${card.itemId}-${queue.length}`} className="relative" initial={reduce ? false : { opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
        {gain ? (
          <motion.span key={gain.n} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-2 z-10 -translate-x-1/2 rounded-full bg-success px-3 py-1 text-sm font-extrabold text-foreground"
            initial={{ opacity: 1, y: 0 }} animate={reduce ? { opacity: 0 } : { opacity: 0, y: -48 }} transition={{ duration: 0.9 }}>+{gain.xp} XP</motion.span>
        ) : null}
      <button type="button" onClick={flip} className="block w-full" aria-label={flipped ? "Kartu sisi belakang. Tekan untuk membalik" : "Kartu sisi depan. Tekan untuk melihat jawaban"}>
        <FlipCard flipped={flipped}
          front={<p className="text-6xl font-bold">{card.reading ? <Furigana word={card.front} reading={card.reading} /> : <span lang="ja">{card.front}</span>}</p>}
          back={<div className="space-y-2"><p className="text-2xl font-bold">{card.back}</p>{card.detail ? <p lang="ja" className="text-muted-foreground">{card.detail}</p> : null}</div>} />
      </button>
      </motion.div>
      <div className="flex justify-center gap-2"><SpeakButton text={card.speak} label="Putar suara" /><Button variant="outline" onClick={flip}>{flipped ? "Sembunyikan" : "Tampilkan jawaban"} <kbd className="rounded bg-muted px-1.5 text-xs">Space</kbd></Button></div>
      {error ? <p role="alert" className="text-center text-sm text-danger">{error}</p> : null}
      {flipped ? (
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Nilai ingatanmu">
          {GRADES.map(([label, v]) => (
            <motion.div key={label} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : v * 0.05, type: "spring", stiffness: 420, damping: 26 }}
              whileTap={reduce || pending ? undefined : { scale: 0.95 }}>
              <Button className="w-full" variant={v === 0 ? "secondary" : "outline"} disabled={pending} onClick={() => grade(v)}><kbd className="rounded bg-muted px-1.5 text-xs">{v + 1}</kbd> {label}</Button>
            </motion.div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
