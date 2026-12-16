"use client";
/**
 * Efek suara sintetis (Web Audio API): tanpa berkas audio, tanpa unduhan, tanpa hak cipta.
 * Hanya dibunyikan setelah interaksi pengguna (kebijakan autoplay browser) dan bisa dimatikan
 * lewat tombol suara; pilihan disimpan di localStorage.
 */
const KEY = "manabii:sfx";
const listeners = new Set<() => void>();

export function isSfxEnabled(): boolean {
  try { return window.localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setSfxEnabled(on: boolean) {
  try { window.localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* penyimpanan diblokir: abaikan */ }
  listeners.forEach((l) => l());
}
const VOL_KEY = "manabii:sfx-volume";
/** Volume efek suara 0–1 (bawaan 0,8). */
export function getSfxVolume(): number {
  try {
    const v = Number(window.localStorage.getItem(VOL_KEY));
    return window.localStorage.getItem(VOL_KEY) === null || !Number.isFinite(v) ? 0.8 : Math.min(1, Math.max(0, v));
  } catch { return 0.8; }
}
export function setSfxVolume(v: number) {
  try { window.localStorage.setItem(VOL_KEY, String(Math.min(1, Math.max(0, v)))); } catch { /* abaikan */ }
  listeners.forEach((l) => l());
}
export function subscribeSfx(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}

let ctx: AudioContext | null = null;
export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

// Buka kunci AudioContext pada interaksi pertama agar suara pertama tidak terlewat.
if (typeof window !== "undefined") {
  const unlock = () => { getAudioContext(); window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

interface Tone { freq: number; at?: number; dur?: number; type?: OscillatorType; gain?: number; to?: number }

function play(tones: Tone[]) {
  const volume = getSfxVolume();
  if (!isSfxEnabled() || volume <= 0) return;
  const c = getAudioContext();
  if (!c) return;
  const t0 = c.currentTime;
  for (const { freq, at = 0, dur = 0.15, type = "sine", gain = 0.12, to } of tones) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0 + at);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + at + dur);
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * volume), t0 + at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0 + at);
    osc.stop(t0 + at + dur + 0.02);
  }
}

const C5 = 523.25;
const semis = (n: number) => 2 ** (n / 12);

export const sfx = {
  /** Ketukan ringan saat memilih sesuatu. */
  tap: () => play([{ freq: 520, dur: 0.05, type: "triangle", gain: 0.06 }]),
  /** Kartu dibalik. */
  flip: () => play([{ freq: 700, to: 330, dur: 0.08, type: "triangle", gain: 0.07 }]),
  /** Jawaban benar; nadanya naik mengikuti kombo (maks. 7 langkah). */
  correct: (combo = 1) => {
    const root = C5 * semis(Math.min(Math.max(combo - 1, 0), 7) * 2);
    play([
      { freq: root, dur: 0.12, type: "sine" },
      { freq: root * semis(4), at: 0.09, dur: 0.16, type: "sine" },
      ...(combo >= 3 ? [{ freq: root * 2, at: 0.2, dur: 0.18, type: "triangle" as const, gain: 0.07 }] : []),
    ]);
  },
  /** Jawaban salah: nada rendah turun. */
  wrong: () => play([{ freq: 220, to: 130, dur: 0.28, type: "sawtooth", gain: 0.07 }]),
  /** Lulus / selesai: arpeggio naik. */
  complete: () => play([C5, C5 * semis(4), C5 * semis(7), C5 * 2].map((freq, i) => ({ freq, at: i * 0.11, dur: i === 3 ? 0.5 : 0.18, type: "triangle" as const, gain: 0.1 }))),
  /** Streak naik: tiga nada menaik plus kilau di puncak. */
  streak: () => play([
    ...[7, 12, 16].map((n, i) => ({ freq: C5 * semis(n), at: i * 0.09, dur: 0.18, type: "triangle" as const, gain: 0.09 })),
    { freq: 2093, at: 0.3, dur: 0.4, type: "sine" as const, gain: 0.05 },
  ]),
  /** Level naik: fanfare — arpeggio naik lalu akor penuh yang bertahan. */
  levelUp: () => play([
    ...[0, 4, 7, 12].map((n, i) => ({ freq: C5 * semis(n), at: i * 0.1, dur: 0.2, type: "triangle" as const, gain: 0.1 })),
    ...[12, 16, 19, 24].map((n) => ({ freq: C5 * semis(n), at: 0.45, dur: 0.9, type: "triangle" as const, gain: 0.07 })),
  ]),
  /** Belum lulus: tiga nada turun yang lembut. */
  fail: () => play([392, 330, 262].map((freq, i) => ({ freq, at: i * 0.16, dur: 0.22, type: "sine" as const, gain: 0.09 }))),
};
