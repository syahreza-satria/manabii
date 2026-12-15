// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { isSfxEnabled, setSfxEnabled, sfx, subscribeSfx } from "@/lib/sfx";

describe("sfx", () => {
  beforeEach(() => window.localStorage.clear());

  it("menyala secara bawaan dan pilihan disimpan", () => {
    expect(isSfxEnabled()).toBe(true);
    setSfxEnabled(false);
    expect(isSfxEnabled()).toBe(false);
    expect(window.localStorage.getItem("manabii:sfx")).toBe("off");
    setSfxEnabled(true);
    expect(isSfxEnabled()).toBe(true);
  });

  it("memberi tahu pelanggan saat pilihan berubah", () => {
    const cb = vi.fn();
    const off = subscribeSfx(cb);
    setSfxEnabled(false);
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    setSfxEnabled(true);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it("tidak melempar error tanpa AudioContext (jsdom) maupun saat dimatikan", () => {
    expect(() => { sfx.tap(); sfx.flip(); sfx.correct(5); sfx.wrong(); sfx.complete(); sfx.fail(); }).not.toThrow();
    setSfxEnabled(false);
    expect(() => sfx.complete()).not.toThrow();
  });
});
