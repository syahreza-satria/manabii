"use client";
import { useEffect, useMemo, useState } from "react";
import { Flame, Sparkles, Star } from "lucide-react";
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

/** Banner "Level naik!": lencana berpendar, angka level menggulung, dan percikan menyebar. */
export function LevelUp({ from, to, delay = 0.6 }: { from: number; to: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div role="status" aria-label={`Level naik dari ${from} menjadi ${to}`}
      initial={reduce ? false : { scale: 0.5, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 14, delay: reduce ? 0 : delay }}
      className="relative mx-auto flex w-fit items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-amber-100 to-sakura px-6 py-4 text-amber-900 dark:from-amber-500/25 dark:to-pink-500/20 dark:text-amber-100">
      {reduce ? null : (
        <motion.span aria-hidden="true" className="pointer-events-none absolute -left-8 top-1/2 size-24 -translate-y-1/2 rounded-full bg-amber-300/50 blur-2xl"
          animate={{ opacity: [0.3, 0.9, 0.3], scale: [1, 1.3, 1] }} transition={{ duration: 2, repeat: Infinity, delay }} />
      )}
      <motion.span aria-hidden="true" className="relative grid size-16 shrink-0 place-items-center rounded-full bg-amber-400 text-amber-950 shadow-lg"
        animate={reduce ? undefined : { scale: [1, 1.25, 1], rotate: [0, -10, 10, 0] }} transition={{ duration: 0.8, delay: delay + 0.5 }}>
        <Sparkles className="absolute -right-1 -top-1 size-5 text-amber-500" />
        <span className="flex flex-col items-center leading-none">
          <span className="text-[10px] font-bold uppercase tracking-wide">Lv</span>
          <span className="inline-block h-7 overflow-hidden text-2xl font-extrabold">
            <motion.span className="flex flex-col" initial={{ y: reduce ? "-1.75rem" : 0 }} animate={{ y: "-1.75rem" }}
              transition={{ type: "spring", stiffness: 200, damping: 18, delay: reduce ? 0 : delay + 0.6 }}>
              <span className="h-7 leading-7">{from}</span>
              <span className="h-7 leading-7">{to}</span>
            </motion.span>
          </span>
        </span>
      </motion.span>
      <span className="relative text-left">
        <span className="block text-lg font-extrabold">Level naik!</span>
        <span className="block text-sm">Kamu sekarang Level {to}. Terus semangat!</span>
      </span>
    </motion.div>
  );
}

/** Banner "Streak naik!": api bergoyang dan angka menggulung dari hari lama ke hari baru. */
export function StreakUp({ from, to, delay = 0.9 }: { from: number; to: number; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div role="status" aria-label={`Streak naik dari ${from} menjadi ${to} hari`}
      initial={reduce ? false : { scale: 0.6, opacity: 0, y: 12 }} animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 16, delay: reduce ? 0 : delay }}
      className="mx-auto flex w-fit items-center gap-3 rounded-2xl bg-orange-100 px-5 py-3 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200">
      <motion.span aria-hidden="true" animate={reduce ? undefined : { rotate: [0, -14, 14, -10, 10, 0], scale: [1, 1.3, 1.1, 1.3, 1] }} transition={{ duration: 0.9, delay: delay + 0.2 }}>
        <Flame className="size-8 fill-orange-400 text-orange-500" />
      </motion.span>
      <span className="text-left">
        <span className="block text-sm font-bold">Streak naik!</span>
        <span aria-hidden="true" className="flex items-baseline gap-1.5 text-2xl font-extrabold">
          <span className="inline-block h-8 overflow-hidden">
            <motion.span className="flex flex-col" initial={{ y: reduce ? "-2rem" : 0 }} animate={{ y: "-2rem" }} transition={{ type: "spring", stiffness: 200, damping: 20, delay: reduce ? 0 : delay + 0.5 }}>
              <span className="h-8 leading-8">{from}</span>
              <span className="h-8 leading-8">{to}</span>
            </motion.span>
          </span>
          <span className="text-sm font-semibold">hari</span>
        </span>
      </span>
    </motion.div>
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
