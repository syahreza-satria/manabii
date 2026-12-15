/** Tanggal YYYY-MM-DD menurut zona waktu tertentu. */
export function todayIn(timeZone: string, date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
export function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds} dtk`;
  const m = Math.floor(seconds / 60);
  return m < 60 ? `${m} mnt${seconds % 60 ? ` ${seconds % 60} dtk` : ""}` : `${Math.floor(m / 60)} j ${m % 60} mnt`;
}
