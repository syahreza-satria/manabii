"use client";
import { useEffect, useMemo, useState } from "react";
import { Flame, Star } from "lucide-react";
import { animate, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils/cn";

/** Pseudo-acak deterministik (murni) agar render tetap idempoten. */
const rnd = (seed: number) => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };

const COLORS = ["#E85D5D", "#F4B6C2", "#8BC9A8", "#F5C26B", "#7FB2E5"];

/** Hujan konfeti sekali jalan. Dekoratif (aria-hidden); tidak dirender bila pengguna meminta reduced motion. */
export function Confetti({ count = 36 }: { count?: number }) {
  const reduce = useReducedMotion();
  const pieces = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      id: i, left: rnd(i + 1) * 100, delay: rnd(i + 101) * 0.4, duration: 1.6 + rnd(i + 201) * 1.2,
      drift: (rnd(i + 301) - 0.5) * 160, spin: (rnd(i + 401) - 0.5) * 720, size: 6 + rnd(i + 501) * 6, color: COLORS[i % COLORS.length],
    })),
    [count],
  );
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <motion.span key={p.id} className="absolute top-0 block rounded-[2px]"
          style={{ left: `${p.left}%`, width: p.size, height: p.size * 1.6, backgroundColor: p.color }}
          initial={{ y: -20, opacity: 1, rotate: 0 }}
          animate={{ y: "105vh", x: p.drift, rotate: p.spin, opacity: [1, 1, 0] }}
          transition={{ duration: p.duration, delay: p.delay, ease: "easeIn" }} />
      ))}
    </div>
  );
}

/** Angka yang menghitung naik dari 0. Memakai nilai akhir langsung bila reduced motion. */
export function CountUp({ to, prefix = "", suffix = "", duration = 1 }: { to: number; prefix?: string; suffix?: string; duration?: number }) {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const controls = animate(0, to, { duration, ease: "easeOut", onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [to, duration, reduce]);
  return <>{prefix}{reduce ? to : value}{suffix}</>;
}

/** Tiga bintang berdasarkan akurasi (≥90 → 3, ≥75 → 2, lulus → 1). Hanya tampilan; tidak memengaruhi XP. */
export function starsFor(accuracy: number, passed: boolean) {
  if (!passed) return 0;
  return accuracy >= 90 ? 3 : accuracy >= 75 ? 2 : 1;
}

export function Stars({ earned }: { earned: number }) {
  const reduce = useReducedMotion();
  return (
    <div role="img" aria-label={`${earned} dari 3 bintang`} className="flex justify-center gap-2">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} initial={reduce ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14, delay: reduce ? 0 : 0.3 + i * 0.25 }}>
          <Star className={cn("size-10", i < earned ? "fill-amber-400 text-amber-500" : "text-muted-foreground/40")} aria-hidden="true" />
        </motion.span>
      ))}
    </div>
  );
}

/** Lencana kombo jawaban benar beruntun; muncul mulai 2 beruntun dan "memantul" tiap bertambah. */
export function ComboBadge({ combo }: { combo: number }) {
  const reduce = useReducedMotion();
  if (combo < 2) return null;
  return (
    <motion.span key={combo} role="status" aria-label={`${combo} jawaban benar beruntun`}
      initial={reduce ? false : { scale: 0.5, y: 6 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}
      className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-sm font-extrabold text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
      <Flame className="size-4" aria-hidden="true" />×{combo}
    </motion.span>
  );
}
