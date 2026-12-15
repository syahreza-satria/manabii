"use client";
/** Ucapkan teks Jepang dengan Web Speech API (voice ja-JP bila ada). Mengembalikan false bila tidak didukung. */
export function speak(text: string, rate = 0.9): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return false;
  const synth = window.speechSynthesis;
  const voice = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase() === "ja-jp") ?? synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("ja"));
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP";
  if (voice) u.voice = voice;
  u.rate = rate;
  synth.speak(u);
  return true;
}
