// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { isBgmEnabled, setBgmEnabled, startBgm, stopBgm, subscribeBgm } from "@/lib/bgm";

describe("bgm", () => {
  beforeEach(() => window.localStorage.clear());

  it("mati secara bawaan dan pilihan disimpan", () => {
    expect(isBgmEnabled()).toBe(false);
    setBgmEnabled(true);
    expect(isBgmEnabled()).toBe(true);
    expect(window.localStorage.getItem("manabii:bgm")).toBe("on");
    setBgmEnabled(false);
    expect(isBgmEnabled()).toBe(false);
  });

  it("memberi tahu pelanggan saat pilihan berubah", () => {
    const cb = vi.fn();
    const off = subscribeBgm(cb);
    setBgmEnabled(true);
    expect(cb).toHaveBeenCalledTimes(1);
    off();
    setBgmEnabled(false);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it("tidak melempar error tanpa AudioContext (jsdom)", () => {
    expect(() => { startBgm(); stopBgm(); }).not.toThrow();
  });
});
