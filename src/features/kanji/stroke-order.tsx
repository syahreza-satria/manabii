"use client";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Animasi urutan goresan dari path KanjiVG (viewBox 0 0 109 109). */
export function StrokeOrder({ paths, label }: { paths: string[]; label: string }) {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  if (!paths.length) return <p className="text-sm text-muted-foreground">Data urutan goresan belum tersedia.</p>;
  return (
    <div className="space-y-2">
      <svg key={run} viewBox="0 0 109 109" role="img" aria-label={`Urutan goresan ${label}`} className="mx-auto aspect-square w-full max-w-60 rounded-3xl border bg-card">
        <g fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
          {paths.map((d, i) => (
            <motion.path key={i} d={d} initial={reduce ? false : { pathLength: 0, opacity: 0.2 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.6, delay: i * 0.7 }} />
          ))}
        </g>
      </svg>
      <div className="text-center"><Button size="sm" variant="outline" onClick={() => setRun((r) => r + 1)}>Putar ulang</Button></div>
    </div>
  );
}
