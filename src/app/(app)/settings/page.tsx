import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/state";
import { SettingsForm } from "@/features/auth/settings-form";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const { profile } = await requireUser();
  return (
    <div className="space-y-6">
      <PageHeader ja="設定" title="Pengaturan" description="Profil, target belajar, dan preferensi tampilan." />
      <SettingsForm profile={profile} />
    </div>
  );
}
