"use client";
import { Check, Plus, Star } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { addToReviewAction, setLearnedAction, toggleFavoriteAction } from "@/features/vocabulary/actions";
import type { Vocabulary } from "@/types/db";
import { Furigana } from "./furigana";
import { SpeakButton } from "./speak-button";

export function VocabCard({ word, category, favorite, learned }: { word: Vocabulary; category: string; favorite: boolean; learned: boolean }) {
  const [fav, setFav] = useOptimistic(favorite);
  const [done, setDone] = useOptimistic(learned);
  const [note, setNote] = useState<string | null>(null);
  const [, start] = useTransition();

  return (
    <Card className="flex h-full flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-3xl font-bold"><Furigana word={word.word} reading={word.reading} /></p>
          <p className="text-sm text-muted-foreground">{word.romaji}</p>
        </div>
        <div className="flex">
          <SpeakButton text={word.reading} label={`Ucapkan ${word.reading}`} />
          <Button variant="ghost" size="icon" aria-pressed={fav} aria-label={fav ? "Hapus dari favorit" : "Tambah ke favorit"}
            onClick={() => start(async () => { setFav(!fav); const r = await toggleFavoriteAction("vocabulary", word.id, !fav); if (!r.ok) setNote(r.error ?? "Gagal."); })}>
            <Star className={fav ? "fill-brand text-brand" : ""} />
          </Button>
        </div>
      </div>
      <div>
        <p className="font-semibold">{word.meaning_id}</p>
        {word.meaning_en ? <p lang="en" className="text-sm text-muted-foreground">{word.meaning_en}</p> : null}
      </div>
      {word.example_ja ? (
        <div className="rounded-xl bg-muted p-3 text-sm">
          <p lang="ja" className="font-medium">{word.example_ja}</p>
          <p className="text-muted-foreground">{word.example_id}</p>
        </div>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <span className="rounded-full bg-sakura px-3 py-1 text-xs font-semibold text-sakura-foreground">{category}</span>
        <Button size="sm" variant={done ? "success" : "outline"} aria-pressed={done}
          onClick={() => start(async () => { setDone(!done); const r = await setLearnedAction(word.id, !done); if (!r.ok) setNote(r.error ?? "Gagal."); })}>
          <Check /> {done ? "Dipelajari" : "Tandai dipelajari"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => start(async () => { const r = await addToReviewAction("vocabulary", [word.id]); setNote(r.ok ? (r.added ? "Ditambahkan ke review." : "Sudah ada di review.") : (r.error ?? "Gagal.")); })}>
          <Plus /> Review
        </Button>
      </div>
      {note ? <p role="status" className="text-xs text-muted-foreground">{note}</p> : null}
    </Card>
  );
}
