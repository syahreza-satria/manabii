"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/** Latihan mandiri (tanpa XP): pilih jawaban, langsung dicek di klien karena materi ini bukan penilaian resmi. */
export function GrammarPractice({ items }: { items: { prompt: string; answer: string; choices: string[] }[] }) {
  const [picked, setPicked] = useState<Record<number, string>>({});
  return (
    <ol className="space-y-5">
      {items.map((it, n) => {
        const choice = picked[n];
        return (
          <li key={n} className="space-y-3">
            <p lang="ja" className="text-xl font-semibold">{it.prompt}</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Pilihan jawaban">
              {it.choices.map((c) => (
                <Button key={c} type="button" lang="ja" variant="outline" disabled={choice !== undefined} onClick={() => setPicked({ ...picked, [n]: c })}
                  className={cn("h-12 min-w-14 text-lg", choice !== undefined && c === it.answer && "border-success bg-success/30", choice === c && c !== it.answer && "border-danger bg-danger/10")}>{c}</Button>
              ))}
            </div>
            {choice !== undefined ? <p role="status" className="text-sm font-semibold">{choice === it.answer ? "Benar！" : <>Kurang tepat. Jawaban: <span lang="ja">{it.answer}</span></>}</p> : null}
            {choice !== undefined ? <Button type="button" size="sm" variant="ghost" onClick={() => setPicked(({ [n]: _r, ...rest }) => { void _r; return rest; })}>Coba lagi</Button> : null}
          </li>
        );
      })}
    </ol>
  );
}
