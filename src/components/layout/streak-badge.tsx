"use client";
import { Flame } from "lucide-react";
import { useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** Lencana streak di header; "berdenyut" ketika nilainya naik setelah data diperbarui. */
export function StreakBadge({ value }: { value: number }) {
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const reduce = useReducedMotion();
  const prev = useRef(value);
  useEffect(() => {
    if (value > prev.current && !reduce && scope.current) void animate(scope.current, { scale: [1, 1.4, 1], rotate: [0, -8, 8, 0] }, { duration: 0.7 });
    prev.current = value;
  }, [value, reduce, animate, scope]);
  return (
    <span ref={scope} className="inline-flex items-center gap-1 rounded-full bg-sakura px-3 py-1.5 text-sakura-foreground" title="Streak harian">
      <Flame className="size-4" aria-hidden="true" /><span className="sr-only">Streak:</span>{value}
    </span>
  );
}
