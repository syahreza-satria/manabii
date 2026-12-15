import type { SupabaseClient } from "@supabase/supabase-js";
import type { Achievement, DailyActivity } from "@/types/db";

export async function getAchievements(supabase: SupabaseClient, userId: string) {
  const [all, mine] = await Promise.all([
    supabase.from("achievements").select("id,code,name,description,icon,xp_reward").order("position"),
    supabase.from("user_achievements").select("achievement_id,unlocked_at").eq("user_id", userId),
  ]);
  if (all.error) throw new Error(all.error.message);
  const unlocked = new Map((mine.data ?? []).map((r) => [r.achievement_id as string, r.unlocked_at as string]));
  return (all.data as Achievement[]).map((a) => ({ ...a, unlockedAt: unlocked.get(a.id) ?? null }));
}

export async function getActivity(supabase: SupabaseClient, userId: string, fromDate: string) {
  const { data, error } = await supabase
    .from("user_daily_activity")
    .select("activity_date,xp,seconds,lessons_completed,exercises_total,exercises_correct,reviews")
    .eq("user_id", userId).gte("activity_date", fromDate).order("activity_date");
  if (error) throw new Error(error.message);
  return data as DailyActivity[];
}

export async function getLeaderboard(supabase: SupabaseClient, period: "weekly" | "monthly") {
  const { data, error } = await supabase.rpc("get_leaderboard", { p_period: period });
  if (error) throw new Error(error.message);
  return data as { rank: number; display_name: string; xp: number; is_me: boolean }[];
}
