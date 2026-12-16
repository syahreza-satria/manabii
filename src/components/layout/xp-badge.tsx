"use client";
import { Zap } from "lucide-react";
import { useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { levelFromXp } from "@/lib/learning/level";

/** Lencana XP + level di header; "berdenyut" saat level naik setelah data diperbarui. */
export function XpBadge({ value }: { value: number }) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduce = useReducedMotion();
  const { level } = levelFromXp(value);
  const prev = useRef(level);
  useEffect(() => {
    if (level > prev.current && !reduce && scope.current) void animate(scope.current, { scale: [1, 1.35, 1], rotate: [0, 6, -6, 0] }, { duration: 0.7 });
    prev.current = level;
  }, [level, reduce, animate, scope]);
  return (
    <span ref={scope} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5" title={`Level ${level} · Total XP`}>
      <Zap className="size-4 text-brand" aria-hidden="true" />
      <span className="rounded-full bg-amber-200 px-1.5 text-xs text-amber-900"><span className="sr-only">Level </span>Lv {level}</span>
      {value.toLocaleString("id-ID")}<span className="sr-only"> XP</span>
    </span>
  );
}
