import { describe, expect, it } from "vitest";
import { streakIncreased } from "@/lib/learning/streak";

describe("streakIncreased", () => {
  it("true hanya bila streak bertambah", () => {
    expect(streakIncreased(3, 4)).toBe(true);
    expect(streakIncreased(0, 1)).toBe(true);
  });
  it("false bila sama (aktivitas kedua di hari yang sama) atau turun (streak putus lalu mulai lagi)", () => {
    expect(streakIncreased(4, 4)).toBe(false);
    expect(streakIncreased(5, 1)).toBe(false);
  });
  it("false bila salah satu data tidak ada", () => {
    expect(streakIncreased(null, 4)).toBe(false);
    expect(streakIncreased(3, undefined)).toBe(false);
  });
});
