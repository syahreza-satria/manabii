"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Eraser, Volume2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { ComboBadge, Confetti, CountUp, Stars, starsFor } from "@/components/exercises/celebration";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { sfx } from "@/lib/sfx";
import { speak } from "@/lib/speech";
import { cn } from "@/lib/utils/cn";
import type { Kana } from "@/types/db";

const TABS = [["chars", "Karakter"], ["quiz", "Kuis acak"], ["match", "Pasangkan"], ["write", "Menulis"]] as const;
type Tab = (typeof TABS)[number][0];

const SHAKE = { x: [0, -8, 8, -6, 6, 0] };

const sample = <T,>(list: T[], n: number) => [...list].sort(() => Math.random() - 0.5).slice(0, n);

function Grid({ kana }: { kana: Kana[] }) {
  const reduce = useReducedMotion();
  const [showRomaji, setShowRomaji] = useState(true);
  const groups = [["gojuon", "Gojūon"], ["dakuten", "Dakuten"], ["handakuten", "Handakuten"], ["yoon", "Yōon"]] as const;
  return (
    <div className="space-y-6">
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={showRomaji} onChange={(e) => setShowRomaji(e.target.checked)} /> Tampilkan romaji</label>
      {groups.map(([g, name]) => {
        const items = kana.filter((k) => k.kana_group === g);
        if (!items.length) return null;
        return (
          <section key={g} aria-label={name}>
            <h3 className="mb-2 font-bold">{name}</h3>
            <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8">
              {items.map((k, idx) => (
                <motion.li key={k.id} initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : Math.min(idx, 20) * 0.02, type: "spring", stiffness: 400, damping: 24 }}>
                  <motion.button type="button" whileHover={reduce ? undefined : { scale: 1.08 }} whileTap={reduce ? undefined : { scale: 0.9 }} onClick={() => speak(k.char)} aria-label={`${k.char}, ${k.romaji}. Putar suara`}
                    className="flex w-full flex-col items-center rounded-2xl border bg-card py-3 transition-colors hover:border-primary">
                    <span lang="ja" className="text-3xl font-bold">{k.char}</span>
                    <span className={cn("text-xs text-muted-foreground", !showRomaji && "invisible")}>{k.romaji}</span>
                  </motion.button>
                </motion.li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Quiz({ kana }: { kana: Kana[] }) {
  const reduce = useReducedMotion();
  const [round, setRound] = useState(0);
  const questions = useMemo(() => {
    void round;
    return sample(kana, 10).map((k) => ({ k, options: sample([k.romaji, ...sample([...new Set(kana.filter((o) => o.romaji !== k.romaji).map((o) => o.romaji))], 3)], 4) }));
  }, [kana, round]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const q = questions[i];

  if (i >= questions.length) {
    const accuracy = (score / questions.length) * 100;
    return (
      <Card className="space-y-4 p-8 text-center">
        {accuracy >= 80 ? <Confetti /> : null}
        <Stars earned={starsFor(accuracy, accuracy >= 60)} />
        <p className="text-3xl font-extrabold"><CountUp to={score} /> / {questions.length}</p>
        <p className="text-muted-foreground">Latihan ini tidak memberi XP. Selesaikan pelajaran di jalur belajar untuk mendapat XP.</p>
        <Button onClick={() => { setRound(round + 1); setI(0); setScore(0); setCombo(0); setPicked(null); }}>Main lagi</Button>
      </Card>
    );
  }
  const right = picked === q.k.romaji;
  return (
    <Card className="space-y-5 p-6 text-center">
      <div className="flex items-center gap-3">
        <Progress className="flex-1" value={((i + (picked ? 1 : 0)) / questions.length) * 100} aria-label={`Soal ${i + 1} dari ${questions.length}`} />
        <span className="text-sm text-muted-foreground tabular-nums">{i + 1} / {questions.length}</span>
        <ComboBadge combo={combo} />
      </div>
      <motion.p key={`${round}-${i}`} lang="ja" className="font-serif-jp text-8xl"
        initial={reduce ? false : { scale: 0.5, opacity: 0 }}
        animate={reduce || !picked ? { scale: 1, opacity: 1 } : right ? { scale: [1, 1.12, 1], opacity: 1 } : { x: SHAKE.x, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 16 }}>{q.k.char}</motion.p>
      <Button variant="ghost" size="sm" onClick={() => speak(q.k.char)}><Volume2 /> Dengar</Button>
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Pilihan romaji">
        {q.options.map((o, idx) => (
          <motion.div key={`${i}-${o}`} initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={reduce || picked !== o ? { opacity: 1, y: 0, x: 0, scale: 1 } : o === q.k.romaji ? { opacity: 1, y: 0, scale: [1, 1.08, 1] } : { opacity: 1, y: 0, x: SHAKE.x }}
            transition={picked ? { duration: 0.35 } : { delay: reduce ? 0 : idx * 0.05, type: "spring", stiffness: 420, damping: 26 }}
            whileTap={reduce || picked ? undefined : { scale: 0.96 }}>
            <Button variant="outline" size="lg" disabled={picked !== null} className={cn("w-full", picked && o === q.k.romaji && "border-success bg-success/30", picked === o && o !== q.k.romaji && "border-danger bg-danger/10")}
              onClick={() => { setPicked(o); if (o === q.k.romaji) { sfx.correct(combo + 1); setScore((s) => s + 1); setCombo((c) => c + 1); } else { sfx.wrong(); setCombo(0); } }}>{o}</Button>
          </motion.div>
        ))}
      </div>
      {picked ? <Button onClick={() => { if (i + 1 === questions.length) { if (score / questions.length >= 0.6) sfx.complete(); else sfx.fail(); } else sfx.tap(); setI(i + 1); setPicked(null); }}>{i + 1 === questions.length ? "Lihat skor" : "Lanjut"}</Button> : null}
    </Card>
  );
}

function Match({ kana }: { kana: Kana[] }) {
  const reduce = useReducedMotion();
  const [round, setRound] = useState(0);
  const pairs = useMemo(() => { void round; const seen = new Set<string>(); return sample(kana, 40).filter((k) => !seen.has(k.romaji) && seen.add(k.romaji)).slice(0, 6); }, [kana, round]);
  const rights = useMemo(() => sample(pairs.map((p) => p.romaji), pairs.length), [pairs]);
  const [active, setActive] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [miss, setMiss] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const finished = done.size === pairs.length;
  return (
    <Card className="space-y-4 p-6">
      {finished ? <Confetti /> : null}
      <Progress value={(done.size / pairs.length) * 100} aria-label={`${done.size} dari ${pairs.length} pasangan cocok`} />
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-2">{pairs.map((p) => (
          <motion.button key={p.id} type="button" lang="ja" disabled={done.has(p.romaji)} aria-pressed={active === p.romaji} onClick={() => { sfx.tap(); setActive(p.romaji); }}
            animate={reduce ? undefined : done.has(p.romaji) ? { scale: [1, 1.15, 1] } : { scale: active === p.romaji ? 1.05 : 1 }}
            whileTap={reduce ? undefined : { scale: 0.95 }}
            className={cn("w-full rounded-2xl border-2 py-3 text-3xl font-bold", active === p.romaji && "border-primary bg-sakura/50", done.has(p.romaji) && "border-success bg-success/20 opacity-60")}>{p.char}</motion.button>))}</div>
        <div className="space-y-2">{rights.map((r) => (
          <motion.button key={r} type="button" disabled={done.has(r) || !active}
            animate={reduce ? undefined : wrong === r ? { x: SHAKE.x } : done.has(r) ? { scale: [1, 1.15, 1] } : { x: 0, scale: 1 }}
            transition={{ duration: 0.35 }}
            onClick={() => { if (r === active) { if (done.size + 1 === pairs.length) sfx.complete(); else sfx.correct(done.size + 1); setDone(new Set(done).add(r)); } else { sfx.wrong(); setMiss((m) => m + 1); setWrong(r); window.setTimeout(() => setWrong(null), 400); } setActive(null); }}
            className="w-full rounded-2xl border-2 bg-card py-4 text-lg font-semibold disabled:opacity-50">{r}</motion.button>))}</div>
      </div>
      <p role="status" className="text-center text-sm">{finished ? `Selesai! Salah ${miss} kali.` : `Cocok ${done.size}/${pairs.length} · salah ${miss}`}</p>
      {finished ? <div className="text-center"><Button onClick={() => { setRound(round + 1); setDone(new Set()); setMiss(0); setActive(null); }}>Main lagi</Button></div> : null}
    </Card>
  );
}

function Write({ kana }: { kana: Kana[] }) {
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [target, setTarget] = useState(() => kana[0]);
  const [guide, setGuide] = useState(true);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const dark = document.documentElement.classList.contains("dark");
    ctx.lineWidth = 10; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = dark ? "#fff8ed" : "#252525";
    const pos = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) * c.width) / r.width, ((e.clientY - r.top) * c.height) / r.height]; };
    const down = (e: PointerEvent) => { drawing.current = true; c.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.1, y); ctx.stroke(); };
    const move = (e: PointerEvent) => { if (!drawing.current) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); };
    const up = () => { drawing.current = false; };
    c.addEventListener("pointerdown", down); c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    return () => { c.removeEventListener("pointerdown", down); c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up); };
  }, []);

  const clear = () => canvas.current?.getContext("2d")?.clearRect(0, 0, 400, 400);
  const pick = (k: Kana) => { setTarget(k); clear(); };
  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">Tulis: <motion.span key={target.id} lang="ja" className="inline-block text-xl" initial={reduce ? false : { scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 12 }}>{target.char}</motion.span> <span className="text-muted-foreground">({target.romaji})</span></p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setGuide((g) => !g)} aria-pressed={guide}>{guide ? "Sembunyikan panduan" : "Tampilkan panduan"}</Button>
          <Button size="sm" variant="outline" onClick={clear}><Eraser /> Hapus</Button>
          <Button size="sm" onClick={() => pick(sample(kana, 1)[0])}>Acak</Button>
        </div>
      </div>
      <div className="relative mx-auto aspect-square w-full max-w-sm touch-none rounded-3xl border-2 bg-card">
        {guide ? <span lang="ja" aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center font-serif-jp text-[10rem] leading-none opacity-15">{target.char}</span> : null}
        <canvas ref={canvas} width={400} height={400} className="absolute inset-0 size-full cursor-crosshair" aria-label={`Kanvas menulis ${target.char}`} role="img" />
      </div>
      <p className="text-center text-xs text-muted-foreground">Latihan bebas dengan jari atau mouse. Penilaian tulisan otomatis belum tersedia; bandingkan sendiri dengan panduan.</p>
    </Card>
  );
}

export function KanaPractice({ kana }: { kana: Kana[]; script: "hiragana" | "katakana" }) {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<Tab>("chars");
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Mode latihan" className="flex flex-wrap gap-2">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" type="button" id={`tab-${id}`} aria-selected={tab === id} aria-controls="panel" onClick={() => setTab(id)}
            className={cn("relative rounded-full border-2 px-5 py-2 text-sm font-semibold", tab === id ? "border-primary text-primary-foreground" : "bg-card hover:border-primary/60")}>
            {tab === id ? <motion.span layoutId="kana-tab" className="absolute inset-0 -z-0 rounded-full bg-primary" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 36 }} /> : null}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>
      <motion.div key={tab} id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {tab === "chars" ? <Grid kana={kana} /> : tab === "quiz" ? <Quiz kana={kana} /> : tab === "match" ? <Match kana={kana} /> : <Write kana={kana} />}
      </motion.div>
    </div>
  );
}
