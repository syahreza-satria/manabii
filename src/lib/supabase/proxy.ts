import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { checkAuth } from "./auth-check";

const PROTECTED = ["/dashboard", "/learn", "/vocabulary", "/grammar", "/practice", "/review", "/jlpt", "/statistics", "/settings", "/leaderboard"];
const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

const UNAVAILABLE_HTML = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Layanan sementara tidak tersedia — Manabii</title></head>
<body style="font-family:system-ui,sans-serif;background:#FFF8ED;color:#252525;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center">
<main><h1 style="font-size:1.5rem;margin:0 0 .5rem">Layanan sementara tidak tersedia</h1>
<p style="margin:0 0 1rem;line-height:1.6">Kami belum bisa memverifikasi sesi masuk kamu karena server autentikasi tidak merespons. Datamu aman. Coba lagi sebentar lagi.</p>
<a href="" style="display:inline-block;background:#C94545;color:#fff;padding:.7rem 1.5rem;border-radius:999px;text-decoration:none;font-weight:600">Coba lagi</a></main></body></html>`;

const matches = (path: string, bases: string[]) => bases.some((b) => path === b || path.startsWith(`${b}/`));

/** Menyegarkan sesi Supabase di setiap request dan melindungi rute aplikasi. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // getUser() memvalidasi token ke server Auth (bukan sekadar membaca cookie). Dibatasi waktu agar server Auth yang
  // lambat/mati tidak menahan setiap halaman puluhan detik. Gagal-tertutup: rute terlindungi ditolak (503), bukan dialihkan ke /login.
  const auth = await checkAuth(() => supabase.auth.getUser());
  const path = request.nextUrl.pathname;
  if (auth.status === "unavailable") {
    console.error("[proxy] Supabase Auth tidak terjangkau atau melewati batas waktu.");
    if (matches(path, PROTECTED)) {
      return new NextResponse(UNAVAILABLE_HTML, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "retry-after": "10", "cache-control": "no-store" } });
    }
  }
  const user = auth.status === "user" ? auth.user : null;

  if (!user && matches(path, PROTECTED)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  if (user && matches(path, AUTH_PAGES)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}
