import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkAuth } from "@/lib/supabase/auth-check";

const ok = (user: { id: string } | null, error: { name?: string } | null = null) => () => Promise.resolve({ data: { user }, error });

describe("checkAuth", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("user bila sesi valid", async () => {
    expect(await checkAuth(ok({ id: "u1" }))).toEqual({ status: "user", user: { id: "u1" } });
  });

  it("anonymous bila memang tidak ada sesi (termasuk AuthSessionMissingError)", async () => {
    expect(await checkAuth(ok(null))).toEqual({ status: "anonymous" });
    expect(await checkAuth(ok(null, { name: "AuthSessionMissingError" }))).toEqual({ status: "anonymous" });
  });

  it("unavailable bila fetch ke server Auth gagal (AuthRetryableFetchError)", async () => {
    expect(await checkAuth(ok(null, { name: "AuthRetryableFetchError" }))).toEqual({ status: "unavailable" });
  });

  it("unavailable bila getUser melempar error", async () => {
    expect(await checkAuth(() => Promise.reject(new Error("boom")))).toEqual({ status: "unavailable" });
  });

  it("unavailable bila melewati batas waktu, tanpa menunggu getUser selesai", async () => {
    const hang = () => new Promise<never>(() => {});
    const p = checkAuth(hang, 8000);
    await vi.advanceTimersByTimeAsync(7999);
    let settled = false;
    void p.then(() => { settled = true; });
    await Promise.resolve();
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(await p).toEqual({ status: "unavailable" });
  });

  it("jawaban yang datang tepat sebelum batas waktu tetap diterima", async () => {
    const slow = () => new Promise<{ data: { user: { id: string } | null }; error: null }>((resolve) => setTimeout(() => resolve({ data: { user: { id: "u2" } }, error: null }), 5000));
    const p = checkAuth(slow, 8000);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await p).toEqual({ status: "user", user: { id: "u2" } });
  });

  it("kegagalan yang datang setelah timeout tidak menjadi unhandled rejection", async () => {
    const lateFail = () => new Promise<never>((_, reject) => setTimeout(() => reject(new Error("late")), 20000));
    const p = checkAuth(lateFail, 1000);
    await vi.advanceTimersByTimeAsync(1001);
    expect(await p).toEqual({ status: "unavailable" });
    await vi.advanceTimersByTimeAsync(30000); // tidak boleh melempar
  });
});
