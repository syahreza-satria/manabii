import { describe, expect, it } from "vitest";
import { MAX_LEVEL, leveledUp, levelFromXp, xpForLevel } from "@/lib/learning/level";

describe("levelFromXp", () => {
  it("batas level tepat di ambang", () => {
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(49).level).toBe(1);
    expect(levelFromXp(50).level).toBe(2);
    expect(levelFromXp(149).level).toBe(2);
    expect(levelFromXp(150).level).toBe(3);
    expect(levelFromXp(2250).level).toBe(10);
  });
  it("konsisten dengan xpForLevel untuk semua level", () => {
    for (let n = 1; n <= MAX_LEVEL; n++) {
      expect(levelFromXp(xpForLevel(n)).level).toBe(n);
      if (n > 1) expect(levelFromXp(xpForLevel(n) - 1).level).toBe(n - 1);
    }
  });
  it("progres menuju level berikutnya", () => {
    const l = levelFromXp(100); // Lv2: 50..150
    expect(l).toMatchObject({ level: 2, into: 50, span: 100, remaining: 50, pct: 50, max: false });
  });
  it("level maksimum tidak bertambah lagi", () => {
    const l = levelFromXp(10_000_000);
    expect(l).toMatchObject({ level: MAX_LEVEL, max: true, remaining: 0, pct: 100 });
  });
  it("input tidak valid dianggap 0", () => {
    expect(levelFromXp(-5).level).toBe(1);
    expect(levelFromXp(NaN).level).toBe(1);
  });
});

describe("leveledUp", () => {
  it("true hanya bila level bertambah", () => {
    expect(leveledUp(40, 60)).toBe(true);
    expect(leveledUp(60, 100)).toBe(false);
    expect(leveledUp(40, 49)).toBe(false);
  });
  it("false bila data tidak ada atau XP turun", () => {
    expect(leveledUp(null, 100)).toBe(false);
    expect(leveledUp(10, undefined)).toBe(false);
    expect(leveledUp(200, 10)).toBe(false);
  });
});
