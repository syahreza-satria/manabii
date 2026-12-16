import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetForm } from "@/features/auth/forms";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Atur ulang kata sandi", robots: { index: false } };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/forgot-password");
  return (
    <div className="rise-in space-y-6">
      <div><h1 className="text-3xl font-extrabold">Kata sandi baru</h1><p className="mt-1 text-muted-foreground">Pilih kata sandi baru untuk akunmu.</p></div>
      <ResetForm />
    </div>
  );
}
