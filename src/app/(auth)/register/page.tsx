import type { Metadata } from "next";
import Link from "next/link";
import { GoogleButton } from "@/features/auth/google-button";
import { RegisterForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Daftar", description: "Buat akun Manabii gratis dan mulai belajar bahasa Jepang." };

export default function RegisterPage() {
  return (
    <div className="rise-in space-y-6">
      <div><h1 className="text-3xl font-extrabold">Mulai perjalananmu</h1><p className="mt-1 text-muted-foreground">Buat akun gratis. Progresmu tersimpan aman.</p></div>
      <RegisterForm />
      <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />atau<span className="h-px flex-1 bg-border" /></div>
      <GoogleButton />
      <p className="text-sm text-muted-foreground">Sudah punya akun? <Link className="font-semibold text-primary hover:underline" href="/login">Masuk</Link></p>
      <p className="text-xs text-muted-foreground">Dengan mendaftar, Anda menyetujui <Link className="underline" href="/terms">Ketentuan</Link> dan <Link className="underline" href="/privacy">Kebijakan Privasi</Link>.</p>
    </div>
  );
}
