export const AUTH_TIMEOUT_MS = 8000;

export type AuthCheck<U> = { status: "user"; user: U } | { status: "anonymous" } | { status: "unavailable" };

interface GetUserResult<U> { data: { user: U | null }; error: { name?: string } | null }

/**
 * Memanggil getUser() dengan batas waktu dan membedakan tiga keadaan:
 * - user: sesi valid.
 * - anonymous: memang tidak ada sesi (termasuk AuthSessionMissingError).
 * - unavailable: server Auth tidak terjangkau / terlalu lama (timeout, gagal fetch).
 * "unavailable" BUKAN berarti pengguna logout: pemanggil harus menolak akses terlindungi (fail closed) tanpa mengalihkan ke /login.
 */
export async function checkAuth<U>(getUser: () => Promise<GetUserResult<U>>, timeoutMs = AUTH_TIMEOUT_MS): Promise<AuthCheck<U>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => { timer = setTimeout(() => resolve("timeout"), timeoutMs); });
  try {
    const pending = getUser();
    pending.catch(() => {}); // bila kalah balapan lalu gagal belakangan, jangan jadi unhandled rejection
    const result = await Promise.race([pending, timeout]);
    if (result === "timeout") return { status: "unavailable" };
    if (result.data.user) return { status: "user", user: result.data.user };
    if (result.error?.name === "AuthRetryableFetchError") return { status: "unavailable" };
    return { status: "anonymous" };
  } catch {
    return { status: "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}
