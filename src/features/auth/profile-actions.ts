"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validations/profile";

export async function updateProfileAction(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Silakan masuk kembali." };
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return { ok: false, error: "Gagal menyimpan pengaturan." };
  revalidatePath("/", "layout");
  return { ok: true };
}

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export async function uploadAvatarAction(formData: FormData): Promise<{ ok: boolean; error?: string; url?: string }> {
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Pilih berkas gambar." };
  const ext = TYPES[file.type];
  if (!ext) return { ok: false, error: "Format harus PNG, JPG, atau WebP." };
  if (file.size > 1_048_576) return { ok: false, error: "Ukuran maksimal 1 MB." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Silakan masuk kembali." };
  const path = `${user.id}/avatar-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { ok: false, error: "Unggahan gagal. Pastikan bucket avatar sudah dibuat (migrasi storage)." };
  const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  const { error: upd } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
  if (upd) return { ok: false, error: "Gagal menyimpan avatar." };
  revalidatePath("/", "layout");
  return { ok: true, url };
}
