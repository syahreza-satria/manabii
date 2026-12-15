"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "next-themes";
import { useState, useTransition } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SoundSetting } from "@/components/layout/sound-setting";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DAILY_GOALS, PROFICIENCY_LEVELS } from "@/lib/constants/site";
import { profileSchema, type ProfileValues } from "@/lib/validations/profile";
import type { Profile } from "@/types/db";
import { logoutAction } from "./actions";
import { updateProfileAction, uploadAvatarAction } from "./profile-actions";

const TIMEZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "Asia/Tokyo", "Asia/Singapore", "UTC"];
const select = "h-11 w-full rounded-2xl border-2 border-input bg-card px-4";

export function SettingsForm({ profile }: { profile: Profile }) {
  const { setTheme } = useTheme();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [avatar, setAvatar] = useState(profile.avatar_url);
  const [pending, start] = useTransition();
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(profileSchema) as unknown as Resolver<ProfileValues>,
    defaultValues: {
      display_name: profile.display_name, ui_language: profile.ui_language, proficiency_level: profile.proficiency_level as ProfileValues["proficiency_level"],
      daily_goal_minutes: profile.daily_goal_minutes, notifications_enabled: profile.notifications_enabled, theme: profile.theme,
      timezone: TIMEZONES.includes(profile.timezone) ? profile.timezone : "Asia/Jakarta", show_on_leaderboard: profile.show_on_leaderboard,
    },
  });

  const onSubmit = handleSubmit((values) => start(async () => {
    const r = await updateProfileAction(values);
    if (r.ok) setTheme(values.theme);
    setMsg({ ok: r.ok, text: r.ok ? "Pengaturan tersimpan." : (r.error ?? "Gagal menyimpan.") });
  }));

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center gap-4 p-5">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatar} alt={`Avatar ${profile.display_name}`} className="size-20 rounded-full object-cover" />
        ) : <span className="grid size-20 place-items-center rounded-full bg-primary text-3xl font-bold text-primary-foreground" aria-hidden="true">{profile.display_name.slice(0, 1).toUpperCase()}</span>}
        <form action={(fd) => start(async () => { const r = await uploadAvatarAction(fd); if (r.ok && r.url) setAvatar(r.url); setMsg({ ok: r.ok, text: r.ok ? "Avatar diperbarui." : (r.error ?? "Gagal.") }); })} className="space-y-2">
          <Label htmlFor="avatar">Avatar (PNG/JPG/WebP, maks. 1 MB)</Label>
          <div className="flex gap-2"><input id="avatar" name="avatar" type="file" accept="image/png,image/jpeg,image/webp" required className="text-sm" /><Button type="submit" size="sm" variant="outline" disabled={pending}>Unggah</Button></div>
        </form>
      </Card>

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Card className="space-y-5 p-6">
          <div className="space-y-1.5"><Label htmlFor="display_name">Nama tampilan</Label><Input id="display_name" aria-invalid={!!errors.display_name} {...register("display_name")} />{errors.display_name ? <p className="text-sm text-danger">{errors.display_name.message}</p> : null}</div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="ui_language">Bahasa belajar / antarmuka</Label><select id="ui_language" className={select} {...register("ui_language")}><option value="id">Bahasa Indonesia</option><option value="en">English (antarmuka belum diterjemahkan)</option></select></div>
            <div className="space-y-1.5"><Label htmlFor="proficiency_level">Level kemahiran</Label><select id="proficiency_level" className={select} {...register("proficiency_level")}>{PROFICIENCY_LEVELS.map((l) => <option key={l} value={l}>{l === "beginner" ? "Pemula" : `JLPT ${l}`}</option>)}</select></div>
            <div className="space-y-1.5"><Label htmlFor="daily_goal_minutes">Target harian</Label><select id="daily_goal_minutes" className={select} {...register("daily_goal_minutes")}>{DAILY_GOALS.map((m) => <option key={m} value={m}>{m} menit</option>)}</select>{errors.daily_goal_minutes ? <p className="text-sm text-danger">{errors.daily_goal_minutes.message}</p> : null}</div>
            <div className="space-y-1.5"><Label htmlFor="theme">Tema</Label><select id="theme" className={select} {...register("theme")}><option value="system">Ikuti sistem</option><option value="light">Terang</option><option value="dark">Gelap</option></select></div>
            <div className="space-y-1.5"><Label htmlFor="timezone">Zona waktu (untuk streak & target harian)</Label><select id="timezone" className={select} {...register("timezone")}>{TIMEZONES.map((t) => <option key={t}>{t}</option>)}</select></div>
          </div>
          <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5" {...register("notifications_enabled")} /> Preferensi notifikasi pengingat belajar <span className="font-normal text-muted-foreground">(disimpan; pengiriman notifikasi belum tersedia)</span></label>
          <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5" {...register("show_on_leaderboard")} /> Tampilkan saya di papan peringkat</label>
        </Card>
        {msg ? <p role="status" className={`rounded-xl p-3 text-sm ${msg.ok ? "bg-success/30" : "bg-danger/10 text-danger"}`}>{msg.text}</p> : null}
        <Button type="submit" disabled={pending}>{pending ? "Menyimpan…" : "Simpan pengaturan"}</Button>
      </form>

      <SoundSetting />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div><p className="font-bold">Akun</p><p className="text-sm text-muted-foreground">Penghapusan akun: hubungi pengelola layanan (belum ada penghapusan mandiri).</p></div>
        <form action={logoutAction}><Button type="submit" variant="outline">Keluar</Button></form>
      </Card>
    </div>
  );
}
