import { z } from "zod";

export const profileSchema = z.object({
  display_name: z.string().trim().min(1, "Nama wajib diisi.").max(60, "Maksimal 60 karakter."),
  ui_language: z.enum(["id", "en"]),
  proficiency_level: z.enum(["beginner", "N5", "N4", "N3", "N2", "N1"]),
  daily_goal_minutes: z.coerce.number().int().refine((n) => [5, 10, 15, 20, 30].includes(n), "Pilih 5, 10, 15, 20, atau 30 menit."),
  notifications_enabled: z.boolean(),
  theme: z.enum(["system", "light", "dark"]),
  timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }, "Zona waktu tidak valid."),
  show_on_leaderboard: z.boolean(),
});
export type ProfileValues = z.infer<typeof profileSchema>;
