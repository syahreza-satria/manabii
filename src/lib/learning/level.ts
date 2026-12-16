/**
 * Level XP (level pemain): dihitung murni dari total XP, tanpa kolom database.
 * Ambang kumulatif untuk mencapai level n = 25·n·(n−1): Lv2 = 50 XP, Lv3 = 150, Lv5 = 500, Lv10 = 2.250.
 * Ini berbeda dari "level kemahiran" (Pemula/N5…) yang dipilih pengguna di Pengaturan.
 */
export const MAX_LEVEL = 50;

export const xpForLevel = (n: number) => 25 * n * (n - 1);

export interface LevelInfo {
  level: number;
  xp: number;
  /** XP yang sudah terkumpul di level ini. */
  into: number;
  /** Total XP yang dibutuhkan level ini untuk naik (0 di level maksimum). */
  span: number;
  /** Sisa XP ke level berikutnya (0 di level maksimum). */
  remaining: number;
  pct: number;
  max: boolean;
}

export function levelFromXp(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let level = Math.min(MAX_LEVEL, Math.max(1, Math.floor((25 + Math.sqrt(625 + 100 * xp)) / 50)));
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++;
  while (level > 1 && xp < xpForLevel(level)) level--;
  const into = xp - xpForLevel(level);
  if (level >= MAX_LEVEL) return { level, xp, into, span: 0, remaining: 0, pct: 100, max: true };
  const span = xpForLevel(level + 1) - xpForLevel(level);
  return { level, xp, into, span, remaining: span - into, pct: Math.round((into / span) * 100), max: false };
}

/** True bila level naik; data tidak lengkap dianggap tidak naik. */
export function leveledUp(beforeXp: number | null | undefined, afterXp: number | null | undefined): boolean {
  return typeof beforeXp === "number" && typeof afterXp === "number" && levelFromXp(afterXp).level > levelFromXp(beforeXp).level;
}
