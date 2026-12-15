"use client";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

/**
 * Kartu yang berputar 3D saat dibalik. Sisi yang tersembunyi disembunyikan dari pembaca layar.
 * Bila pengguna meminta reduced motion, hanya sisi aktif yang dirender tanpa animasi.
 */
export function FlipCard({ flipped, front, back, className }: { flipped: boolean; front: ReactNode; back: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  const face = cn("grid place-items-center p-8 text-center", className);
  if (reduce) return <Card className={cn("min-h-72", face)}>{flipped ? back : front}</Card>;
  const hidden = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;
  return (
    <div className="min-h-72" style={{ perspective: 1200 }}>
      <motion.div className="relative min-h-72" style={{ transformStyle: "preserve-3d" }}
        animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: "spring", stiffness: 220, damping: 22 }}>
        <Card aria-hidden={flipped} className={cn("absolute inset-0", face)} style={hidden}>{front}</Card>
        <Card aria-hidden={!flipped} className={cn("absolute inset-0", face)} style={{ ...hidden, transform: "rotateY(180deg)" }}>{back}</Card>
      </motion.div>
    </div>
  );
}
