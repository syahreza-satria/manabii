"use client";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/** Anak-anaknya (StaggerItem) muncul berurutan. Tanpa animasi bila pengguna meminta reduced motion. */
export function StaggerGroup({ children, className, step = 0.06 }: { children: ReactNode; className?: string; step?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : "hidden"} animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: step } } }}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 26 } } }}>
      {children}
    </motion.div>
  );
}
