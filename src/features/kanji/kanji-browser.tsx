"use client";
import { Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SpeakButton } from "@/components/vocabulary/speak-button";
import { addToReviewAction } from "@/features/vocabulary/actions";
import { sfx } from "@/lib/sfx";
import { cn } from "@/lib/utils/cn";
import type { Kanji } from "@/types/db";
import { StrokeOrder } from "./stroke-order";

export function KanjiBrowser({ kanji }: { kanji: Kanji[] }) {
  const reduce = useReducedMotion();
  const [sel, setSel] = useState(kanji[0]);
  const [note, setNote] = useState<string | null>(null);
  const [, start] = useTransition();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <ul className="grid grid-cols-5 content-start gap-2 sm:grid-cols-8 lg:grid-cols-6" aria-label="Daftar kanji">
        {kanji.map((k, idx) => (
          <motion.li key={k.id} initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : Math.min(idx, 24) * 0.015, type: "spring", stiffness: 400, damping: 24 }}>
            <motion.button type="button" lang="ja" aria-pressed={sel.id === k.id} whileHover={reduce ? undefined : { scale: 1.08 }} whileTap={reduce ? undefined : { scale: 0.92 }} onClick={() => { sfx.tap(); setSel(k); setNote(null); }}
              className={cn("aspect-square w-full rounded-2xl border-2 bg-card text-2xl font-bold transition-colors", sel.id === k.id ? "border-primary bg-sakura/50" : "hover:border-primary/60")}>{k.char}</motion.button>
          </motion.li>
        ))}
      </ul>
      <Card className="h-fit space-y-4 p-5 lg:sticky lg:top-24" aria-live="polite">
        <div className="flex items-start justify-between">
          <motion.p key={sel.id} lang="ja" className="font-serif-jp text-7xl leading-none" initial={reduce ? false : { scale: 0.5, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }}>{sel.char}</motion.p>
          <div className="text-right text-sm text-muted-foreground"><p>{sel.stroke_count} goresan</p></div>
        </div>
        <p className="text-xl font-bold">{sel.meaning_id}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Onyomi</dt><dd lang="ja">{sel.onyomi.join("、") || "—"}</dd>
          <dt className="text-muted-foreground">Kunyomi</dt><dd lang="ja">{sel.kunyomi.join("、") || "—"}</dd>
        </dl>
        <StrokeOrder paths={sel.stroke_paths} label={sel.char} />
        <div>
          <h3 className="mb-1 text-sm font-bold">Contoh kata</h3>
          <ul className="space-y-1">
            {sel.examples.map((e) => (
              <li key={e.word} className="flex items-center gap-1 text-sm">
                <SpeakButton text={e.reading} label={`Ucapkan ${e.word}`} />
                <span lang="ja" className="font-semibold">{e.word}</span> <span lang="ja" className="text-muted-foreground">({e.reading})</span> <span>— {e.meaning}</span>
              </li>
            ))}
          </ul>
        </div>
        <Button size="sm" variant="outline" onClick={() => start(async () => { const r = await addToReviewAction("kanji", [sel.id]); if (r.ok) sfx.correct(); setNote(r.ok ? (r.added ? "Ditambahkan ke review." : "Sudah ada di review.") : (r.error ?? "Gagal.")); })}><Plus /> Tambah ke review</Button>
        {note ? <p role="status" className="text-xs text-muted-foreground">{note}</p> : null}
      </Card>
    </div>
  );
}
