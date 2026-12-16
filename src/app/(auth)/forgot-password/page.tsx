import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Lupa kata sandi", description: "Atur ulang kata sandi akun Manabii Anda." };

export default function ForgotPasswordPage() {
  return (
    <div className="rise-in space-y-6">
      <div><h1 className="text-3xl font-extrabold">Lupa kata sandi?</h1><p className="mt-1 text-muted-foreground">Masukkan email Anda; kami kirim tautan untuk mengatur ulang.</p></div>
      <ForgotForm />
      <p className="text-sm"><Link className="font-semibold text-primary hover:underline" href="/login">Kembali ke halaman masuk</Link></p>
    </div>
  );
}
