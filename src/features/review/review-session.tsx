"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Furigana } from "@/components/vocabulary/furigana";
import { SpeakButton } from "@/components/vocabulary/speak-button";
import { finishReviewAction, gradeReviewAction } from "./actions";

export interface ReviewCard {
  itemType: "vocabulary" | "kanji"; itemId: string;
  front: string; reading?: string; back: string; detail?: string; speak: string;
}
const GRADES = [["Lupa", 0], ["Sulit", 1], ["Bisa", 2], ["Mudah", 3]] as const;

export function ReviewSession({ cards }: { cards: ReviewCard[] }) {
  const [queue, setQueue] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [xp, setXp] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const shownAt = useRef(0);
  const card = queue[0];

  useEffect(() => { shownAt.current = Date.now(); }, [card?.itemId, queue.length]);

  const grade = useCallback((value: number) => {
    if (!card || !flipped || pending) return;
    start(async () => {
      setError(null);
      const r = await gradeReviewAction({ itemType: card.itemType, itemId: card.itemId, grade: value, seconds: (Date.now() - shownAt.current) / 1000 });
      if (!r.ok) return setError(r.error);
      setXp((x) => x + r.xp);
      setQueue((q) => { const [head, ...rest] = q; return value === 0 ? [...rest.slice(0, 3), head, ...rest.slice(3)] : rest; });
      if (value !== 0) setDone((d) => d + 1);
      setFlipped(false);
    });
  }, [card, flipped, pending]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " " && !(e.target as HTMLElement).closest("button, a, input")) { e.preventDefault(); setFlipped((f) => !f); }
      else if (/^[1-4]$/.test(e.key)) grade(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [grade]);

  useEffect(() => { if (!card && done > 0) void finishReviewAction(); }, [card, done]);

  if (!card) {
    return (
      <Card className="space-y-3 p-10 text-center">
        <p lang="ja" className="font-serif-jp text-5xl text-brand">済</p>
        <h2 className="text-2xl font-extrabold">Sesi review selesai！</h2>
        <p className="text-muted-foreground">{done} kartu ditinjau · +{xp} XP</p>
        <Button asChild><Link href="/dashboard">Kembali ke dashboard</Link></Button>
      </Card>
    );
  }
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <p className="text-center text-sm text-muted-foreground">Sisa {queue.length} kartu · {done} selesai</p>
      <button type="button" onClick={() => setFlipped((f) => !f)} className="block w-full" aria-label={flipped ? "Kartu sisi belakang. Tekan untuk membalik" : "Kartu sisi depan. Tekan untuk melihat jawaban"}>
        <Card className="grid min-h-72 place-items-center p-8 text-center">
          {flipped ? (
            <div className="space-y-2"><p className="text-2xl font-bold">{card.back}</p>{card.detail ? <p lang="ja" className="text-muted-foreground">{card.detail}</p> : null}</div>
          ) : (
            <p className="text-6xl font-bold">{card.reading ? <Furigana word={card.front} reading={card.reading} /> : <span lang="ja">{card.front}</span>}</p>
          )}
        </Card>
      </button>
      <div className="flex justify-center gap-2"><SpeakButton text={card.speak} label="Putar suara" /><Button variant="outline" onClick={() => setFlipped((f) => !f)}>{flipped ? "Sembunyikan" : "Tampilkan jawaban"} <kbd className="rounded bg-muted px-1.5 text-xs">Space</kbd></Button></div>
      {error ? <p role="alert" className="text-center text-sm text-danger">{error}</p> : null}
      {flipped ? (
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Nilai ingatanmu">
          {GRADES.map(([label, v]) => <Button key={label} variant={v === 0 ? "secondary" : "outline"} disabled={pending} onClick={() => grade(v)}><kbd className="rounded bg-muted px-1.5 text-xs">{v + 1}</kbd> {label}</Button>)}
        </div>
      ) : null}
    </div>
  );
}
