"use client";
/**
 * Musik latar sintetis (Web Audio API), dibuat prosedural: tanpa berkas audio dan tanpa hak cipta.
 * Tangga nada pentatonik "yo" (D E G A B) dengan pad lembut dan petikan ala koto yang acak pelan.
 * Bawaannya MATI (harus dinyalakan pengguna); berhenti saat tab disembunyikan.
 */
import { getAudioContext } from "./sfx";

const KEY = "manabii:bgm";
const listeners = new Set<() => void>();

export function isBgmEnabled(): boolean {
  try { return window.localStorage.getItem(KEY) === "on"; } catch { return false; }
}
export function setBgmEnabled(on: boolean) {
  try { window.localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* penyimpanan diblokir: abaikan */ }
  listeners.forEach((l) => l());
}
const VOL_KEY = "manabii:bgm-volume";
/** Volume musik latar 0–1 (bawaan 0,7). */
export function getBgmVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOL_KEY);
    const v = Number(raw);
    return raw === null || !Number.isFinite(v) ? 0.7 : Math.min(1, Math.max(0, v));
  } catch { return 0.7; }
}
export function setBgmVolume(v: number) {
  try { window.localStorage.setItem(VOL_KEY, String(Math.min(1, Math.max(0, v)))); } catch { /* abaikan */ }
  const c = getAudioContext();
  if (c && master && timer) master.gain.setTargetAtTime(MAX_VOLUME * getBgmVolume(), c.currentTime, 0.08);
  listeners.forEach((l) => l());
}
export function subscribeBgm(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
}

const D4 = 293.66;
const semis = (n: number) => 2 ** (n / 12);
const SCALE = [0, 2, 5, 7, 9]; // yo
const ROOTS = [0, 5, 7, 0]; // D – G – A – D, ganti tiap bar
const STEP = 60 / 76 / 2; // not seperdelapan pada 76 BPM
const MAX_VOLUME = 0.55;

let master: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let nextTime = 0;
let step = 0;
let lastNote = 4;

function note(c: AudioContext, freq: number, at: number, dur: number, type: OscillatorType, gain: number, attack: number) {
  if (!master) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function scheduleStep(c: AudioContext, at: number) {
  const bar = Math.floor(step / 8);
  const root = D4 * semis(ROOTS[bar % ROOTS.length]) / 2;
  if (step % 8 === 0) {
    note(c, root, at, 3.6, "sine", 0.07, 0.5);
    note(c, root * 1.5, at, 3.6, "sine", 0.035, 0.7);
  }
  // Melodi: berjalan acak pada tangga nada (±1–2 langkah), kadang diam.
  if (Math.random() < (step % 2 === 0 ? 0.6 : 0.3)) {
    lastNote = Math.min(9, Math.max(0, lastNote + Math.round((Math.random() - 0.5) * 4)));
    const octave = Math.floor(lastNote / 5);
    const freq = D4 * semis(SCALE[lastNote % 5] + octave * 12);
    note(c, freq, at, 1.3, "triangle", 0.05, 0.006);
  }
  step++;
}

function tick() {
  const c = getAudioContext();
  if (!c || c.state !== "running") return;
  if (nextTime < c.currentTime) nextTime = c.currentTime + 0.05;
  while (nextTime < c.currentTime + 0.5) { scheduleStep(c, nextTime); nextTime += STEP; }
}

export function startBgm() {
  if (timer) return;
  const c = getAudioContext();
  if (!c) return;
  if (stopTimer) { clearTimeout(stopTimer); stopTimer = null; }
  if (!master) { master = c.createGain(); master.gain.value = 0; master.connect(c.destination); }
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setValueAtTime(master.gain.value, c.currentTime);
  master.gain.linearRampToValueAtTime(MAX_VOLUME * getBgmVolume(), c.currentTime + 1.5);
  nextTime = c.currentTime + 0.1;
  timer = setInterval(tick, 120);
}

export function stopBgm() {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
  const c = getAudioContext();
  if (c && master) {
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setValueAtTime(master.gain.value, c.currentTime);
    master.gain.linearRampToValueAtTime(0, c.currentTime + 0.6);
  }
}
