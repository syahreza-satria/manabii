import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton } from "@/features/auth/google-button";
import { LoginForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Masuk", description: "Masuk ke akun Manabii untuk melanjutkan belajar." };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <div className="rise-in space-y-6">
      <div><h1 className="text-3xl font-extrabold">おかえり、Selamat datang kembali</h1><p className="mt-1 text-muted-foreground">Masuk untuk melanjutkan belajar.</p></div>
      {error ? <p role="alert" className="rounded-xl bg-danger/10 p-3 text-sm text-danger">Tautan masuk tidak valid atau sudah kedaluwarsa. Coba lagi.</p> : null}
      <LoginForm next={next} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />atau<span className="h-px flex-1 bg-border" /></div>
      <GoogleButton next={next} />
      <p className="text-sm text-muted-foreground">
        <Link className="font-semibold text-primary hover:underline" href="/forgot-password">Lupa kata sandi?</Link>
        {" · "}Belum punya akun? <Link className="font-semibold text-primary hover:underline" href="/register">Daftar</Link>
      </p>
    </div>
  );
}
