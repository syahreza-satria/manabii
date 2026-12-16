"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useState, type ReactNode } from "react";
import { HeroGround, HeroMountain, HeroPetals, HeroRange, HeroSun, HeroTorii, PETAL_PATH } from "./hero-illustration";

const rnd = (seed: number) => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };
const PETAL_COLORS = ["#F4B6C2", "#F8CBD4", "#EE9FB0"];

/** Satu lapisan SVG yang bergeser mengikuti kursor sesuai kedalamannya (parallax). */
function Layer({ sx, sy, depth, children, glow }: { sx: MotionValue<number>; sy: MotionValue<number>; depth: number; children: ReactNode; glow?: boolean }) {
  const x = useTransform(sx, [-1, 1], [-depth, depth]);
  const y = useTransform(sy, [-1, 1], [-depth * 0.6, depth * 0.6]);
  return (
    <motion.svg viewBox="0 0 440 400" aria-hidden="true" className="absolute inset-0 size-full overflow-visible" style={{ x, y }}>
      {glow ? (
        <motion.g style={{ transformOrigin: "220px 170px", transformBox: "view-box" }} animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>{children}</motion.g>
      ) : children}
    </motion.svg>
  );
}

function FallingPetals() {
  const petals = Array.from({ length: 12 }, (_, i) => ({
    id: i, left: rnd(i + 1) * 100, size: 14 + rnd(i + 11) * 14, duration: 9 + rnd(i + 21) * 7, delay: rnd(i + 31) * 8,
    sway: 30 + rnd(i + 41) * 50, spin: 180 + rnd(i + 51) * 360, color: PETAL_COLORS[i % PETAL_COLORS.length],
  }));
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {petals.map((p) => (
        <motion.svg key={p.id} viewBox="-22 -12 44 34" className="absolute top-0" style={{ left: `${p.left}%`, width: p.size, height: p.size * 0.77 }}
          initial={{ y: "-10vh", x: 0, rotate: 0, opacity: 0 }}
          animate={{ y: "110vh", x: [0, p.sway, -p.sway, p.sway / 2], rotate: p.spin, opacity: [0, 0.9, 0.9, 0] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "linear" }}>
          <path d={PETAL_PATH} fill={p.color} />
        </motion.svg>
      ))}
    </div>
  );
}

interface Burst { id: number; x: number; y: number; dx: number; dy: number; rot: number }

/**
 * Pemandangan interaktif untuk halaman auth: parallax mengikuti kursor, matahari berdenyut,
 * kelopak sakura berjatuhan, dan ketukan memunculkan percikan kelopak. Statis bila reduced motion.
 */
export function AuthScene() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 70, damping: 16 });
  const sy = useSpring(my, { stiffness: 70, damping: 16 });
  const [bursts, setBursts] = useState<Burst[]>([]);

  if (reduce) {
    return (
      <div aria-hidden="true" className="absolute inset-0 grid place-items-center">
        <svg viewBox="0 0 440 400" className="w-3/4 max-w-lg"><HeroSun /><HeroRange /><HeroMountain /><HeroGround /><HeroTorii /><HeroPetals /></svg>
      </div>
    );
  }
  return (
    <div aria-hidden="true" className="absolute inset-0 grid cursor-pointer place-items-center"
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set(((e.clientX - r.left) / r.width - 0.5) * 2); my.set(((e.clientY - r.top) / r.height - 0.5) * 2); }}
      onPointerLeave={() => { mx.set(0); my.set(0); }}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const base = Date.now();
        setBursts((b) => [...b, ...Array.from({ length: 7 }, (_, i) => ({ id: base + i, x: e.clientX - r.left, y: e.clientY - r.top, dx: (rnd(base + i) - 0.5) * 220, dy: -40 - rnd(base + i + 9) * 140, rot: (rnd(base + i + 5) - 0.5) * 540 }))].slice(-21));
      }}>
      <FallingPetals />
      <div className="relative aspect-[440/400] w-3/4 max-w-lg">
        <Layer sx={sx} sy={sy} depth={8} glow><HeroSun /></Layer>
        <Layer sx={sx} sy={sy} depth={14}><HeroRange /></Layer>
        <Layer sx={sx} sy={sy} depth={24}><HeroMountain /></Layer>
        <Layer sx={sx} sy={sy} depth={30}><HeroGround /></Layer>
        <Layer sx={sx} sy={sy} depth={42}><HeroTorii /></Layer>
        <Layer sx={sx} sy={sy} depth={60}><HeroPetals /></Layer>
      </div>
      {bursts.map((b) => (
        <motion.svg key={b.id} viewBox="-22 -12 44 34" className="pointer-events-none absolute size-6" style={{ left: b.x - 12, top: b.y - 12 }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.6 }} animate={{ x: b.dx, y: b.dy, rotate: b.rot, opacity: 0, scale: 1.2 }} transition={{ duration: 1.1, ease: "easeOut" }}
          onAnimationComplete={() => setBursts((all) => all.filter((x) => x.id !== b.id))}>
          <path d={PETAL_PATH} fill="#F4B6C2" />
        </motion.svg>
      ))}
    </div>
  );
}
