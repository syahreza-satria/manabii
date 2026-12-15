"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SITE } from "@/lib/constants/site";
import { forgotSchema, loginSchema, registerSchema, resetSchema } from "@/lib/validations/auth";
import { safeNext } from "@/lib/utils/safe-next";

export type ActionState = { error?: string; message?: string };

function friendly(message: string) {
  if (/invalid login credentials/i.test(message)) return "Email atau kata sandi salah.";
  if (/email not confirmed/i.test(message)) return "Email belum dikonfirmasi. Periksa kotak masuk Anda.";
  if (/already registered|already been registered/i.test(message)) return "Email ini sudah terdaftar.";
  if (/rate limit/i.test(message)) return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  return "Terjadi kesalahan. Silakan coba lagi.";
}

export async function loginAction(input: unknown, next?: string): Promise<ActionState> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: friendly(error.message) };
  redirect(safeNext(next));
}

export async function registerAction(input: unknown): Promise<ActionState> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { display_name: parsed.data.displayName }, emailRedirectTo: `${SITE.url}/auth/callback` },
  });
  if (error) return { error: friendly(error.message) };
  if (!data.session) return { message: "Pendaftaran berhasil. Periksa email Anda untuk mengonfirmasi akun." };
  redirect("/dashboard");
}

export async function forgotPasswordAction(input: unknown): Promise<ActionState> {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${SITE.url}/auth/callback?next=/reset-password`,
  });
  if (error && /rate limit/i.test(error.message)) return { error: friendly(error.message) };
  // Respons yang sama baik email terdaftar atau tidak (tidak membocorkan akun).
  return { message: "Jika email terdaftar, tautan untuk mengatur ulang kata sandi telah dikirim." };
}

export async function resetPasswordAction(input: unknown): Promise<ActionState> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Tautan sudah kedaluwarsa. Minta tautan baru." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: friendly(error.message) };
  redirect("/dashboard");
}

export async function googleLoginAction(next?: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${SITE.url}/auth/callback?next=${encodeURIComponent(safeNext(next))}` },
  });
  if (error || !data.url) return { error: "Login Google belum dikonfigurasi." };
  redirect(data.url);
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
