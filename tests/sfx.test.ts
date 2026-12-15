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

describe("volume", () => {
  beforeEach(() => window.localStorage.clear());

  it("efek suara: bawaan 0,8, disimpan, dan dibatasi 0–1", async () => {
    const { getSfxVolume, setSfxVolume } = await import("@/lib/sfx");
    expect(getSfxVolume()).toBe(0.8);
    setSfxVolume(0.3);
    expect(getSfxVolume()).toBe(0.3);
    setSfxVolume(5);
    expect(getSfxVolume()).toBe(1);
    setSfxVolume(-1);
    expect(getSfxVolume()).toBe(0);
  });

  it("musik: bawaan 0,7, disimpan, dan nilai rusak kembali ke bawaan", async () => {
    const { getBgmVolume, setBgmVolume } = await import("@/lib/bgm");
    expect(getBgmVolume()).toBe(0.7);
    setBgmVolume(0.25);
    expect(getBgmVolume()).toBe(0.25);
    window.localStorage.setItem("manabii:bgm-volume", "abc");
    expect(getBgmVolume()).toBe(0.7);
  });
});
