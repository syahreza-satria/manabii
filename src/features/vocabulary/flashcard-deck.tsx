"use client";
import { RotateCw, Shuffle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { FlipCard } from "@/components/vocabulary/flip-card";
import { Furigana } from "@/components/vocabulary/furigana";
import { SpeakButton } from "@/components/vocabulary/speak-button";
import { sfx } from "@/lib/sfx";
import { setLearnedAction } from "./actions";
import type { Vocabulary } from "@/types/db";

/** Mode flashcard sederhana untuk menjelajah kata (tanpa penjadwalan). Penjadwalan SRS ada di halaman Review. */
export function FlashcardDeck({ initial }: { initial: Vocabulary[] }) {
  const [deck, setDeck] = useState(initial);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const reduce = useReducedMotion();
  const [dir, setDir] = useState(1);
  const card = deck[i];
  const flip = () => { sfx.flip(); setFlipped((f) => !f); };

  if (!card) return <p className="text-muted-foreground">Tidak ada kartu.</p>;
  const go = (d: number) => { setDir(d); setI((i + d + deck.length) % deck.length); setFlipped(false); };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <p className="text-center text-sm text-muted-foreground">Kartu {i + 1} dari {deck.length} · {known.size} dipelajari</p>
      <Progress value={(known.size / deck.length) * 100} aria-label={`${known.size} dari ${deck.length} kartu dipelajari`} />
      <motion.div key={`${card.id}-${i}`} initial={reduce ? false : { opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
      <button type="button" onClick={flip} aria-label={flipped ? "Balik ke depan" : "Balik kartu untuk melihat arti"} className="block w-full text-left">
        <FlipCard flipped={flipped}
          front={<p className="text-6xl font-bold"><Furigana word={card.word} reading={card.reading} /></p>}
          back={(
            <div className="space-y-2">
              <p className="text-2xl font-bold">{card.meaning_id}</p>
              {card.meaning_en ? <p lang="en" className="text-muted-foreground">{card.meaning_en}</p> : null}
              <p className="text-muted-foreground">{card.romaji}</p>
              {card.example_ja ? <p className="mt-3 rounded-xl bg-muted p-3 text-sm"><span lang="ja">{card.example_ja}</span><br />{card.example_id}</p> : null}
            </div>
          )} />
      </button>
      </motion.div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="outline" onClick={() => go(-1)}>← Sebelumnya</Button>
        <SpeakButton text={card.reading} label="Ucapkan" />
        <Button variant="outline" onClick={flip}><RotateCw /> Balik</Button>
        <Button variant="outline" onClick={() => go(1)}>Berikutnya →</Button>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <motion.div key={known.has(card.id) ? "k" : "n"} initial={reduce ? false : { scale: 0.85 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
        <Button variant="success" disabled={pending || known.has(card.id)} onClick={() => start(async () => { const r = await setLearnedAction(card.id, true); if (r.ok) { sfx.correct(); setKnown(new Set(known).add(card.id)); } })}>
          {known.has(card.id) ? "Sudah dipelajari ✓" : "Tandai dipelajari"}
        </Button>
        </motion.div>
        <Button variant="ghost" onClick={() => { setDeck([...deck].sort(() => Math.random() - 0.5)); setI(0); setFlipped(false); }}><Shuffle /> Acak</Button>
      </div>
    </div>
  );
}
