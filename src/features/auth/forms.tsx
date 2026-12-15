"use client";
import { AuthForm } from "./auth-form";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "./actions";
import { forgotSchema, loginSchema, registerSchema, resetSchema, type ForgotValues, type LoginValues, type RegisterValues, type ResetValues } from "@/lib/validations/auth";

export function LoginForm({ next }: { next?: string }) {
  return (
    <AuthForm<LoginValues>
      schema={loginSchema}
      defaultValues={{ email: "", password: "" }}
      submitLabel="Masuk"
      action={(v) => loginAction(v, next)}
      fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }, { name: "password", label: "Kata sandi", type: "password", autoComplete: "current-password" }]}
    />
  );
}
export function RegisterForm() {
  return (
    <AuthForm<RegisterValues>
      schema={registerSchema}
      defaultValues={{ displayName: "", email: "", password: "" }}
      submitLabel="Buat akun"
      action={registerAction}
      fields={[
        { name: "displayName", label: "Nama tampilan", autoComplete: "nickname" },
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        { name: "password", label: "Kata sandi (min. 8 karakter)", type: "password", autoComplete: "new-password" },
      ]}
    />
  );
}
export function ForgotForm() {
  return (
    <AuthForm<ForgotValues> schema={forgotSchema} defaultValues={{ email: "" }} submitLabel="Kirim tautan reset" action={forgotPasswordAction}
      fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]} />
  );
}
export function ResetForm() {
  return (
    <AuthForm<ResetValues> schema={resetSchema} defaultValues={{ password: "", confirm: "" }} submitLabel="Simpan kata sandi baru" action={resetPasswordAction}
      fields={[{ name: "password", label: "Kata sandi baru", type: "password", autoComplete: "new-password" }, { name: "confirm", label: "Ulangi kata sandi", type: "password", autoComplete: "new-password" }]} />
  );
}
