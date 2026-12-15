import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});
export const registerSchema = z.object({
  displayName: z.string().trim().min(1, "Nama wajib diisi.").max(60, "Maksimal 60 karakter."),
  email: z.string().trim().email("Email tidak valid."),
  password: z.string().min(8, "Minimal 8 karakter.").max(72, "Maksimal 72 karakter."),
});
export const forgotSchema = z.object({ email: z.string().trim().email("Email tidak valid.") });
export const resetSchema = z
  .object({ password: z.string().min(8, "Minimal 8 karakter.").max(72), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Kata sandi tidak sama." });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotValues = z.infer<typeof forgotSchema>;
export type ResetValues = z.infer<typeof resetSchema>;
