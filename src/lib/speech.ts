"use client";
/**
 * Ucapkan teks Jepang dengan Web Speech API (voice ja-JP bila ada).
 * Mengembalikan false bila tidak didukung. `onFail` dipanggil bila suara tidak mulai
 * (mis. tidak ada voice Jepang di sistem, atau browser memblokir speech synthesis).
 */
export function speak(text: string, rate = 0.9, onFail?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return false;
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const voice = voices.find((v) => v.lang.replace("_", "-").toLowerCase() === "ja-jp") ?? voices.find((v) => v.lang.toLowerCase().startsWith("ja"));
  // Daftar voice sudah termuat tetapi tidak ada voice Jepang: jangan diam-diam membacakan dengan voice lain.
  if (voices.length > 0 && !voice) {
    onFail?.();
    return true;
  }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP";
  if (voice) u.voice = voice;
  u.rate = rate;
  let started = false;
  u.onstart = () => {
    started = true;
  };
  u.onerror = (e) => {
    if (e.error !== "canceled" && e.error !== "interrupted") onFail?.();
  };
  synth.speak(u);
  if (onFail) {
    window.setTimeout(() => {
      if (!started && !synth.speaking) onFail();
    }, 1500);
  }
  return true;
}

export const NO_VOICE_HINT =
  "Suara Jepang tidak tersedia di browser/perangkat ini. Pasang paket bahasa Jepang (Windows: Pengaturan → Waktu & bahasa → Bahasa & wilayah → Jepang → Ucapan) atau coba Chrome/Edge. Brave sering memblokir fitur suara.";
