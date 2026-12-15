import Link from "next/link";
import { Flame, Zap } from "lucide-react";
import { AppNav } from "@/components/layout/app-nav";
import { Logo } from "@/components/layout/logo";
import { BgmPlayer } from "@/components/layout/bgm-player";
import { MusicToggle } from "@/components/layout/music-toggle";
import { SoundToggle } from "@/components/layout/sound-toggle";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/features/auth/actions";
import { requireUser } from "@/lib/auth/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2">Lewati ke konten</a>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r bg-card/60 p-5 lg:flex">
        <Logo href="/dashboard" />
        <div className="flex-1 overflow-y-auto"><AppNav variant="sidebar" /></div>
        <form action={logoutAction}><Button variant="outline" className="w-full" type="submit">Keluar</Button></form>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur">
          <div className="lg:hidden"><Logo href="/dashboard" /></div>
          <div className="ml-auto flex items-center gap-2 text-sm font-bold">
            <span className="inline-flex items-center gap-1 rounded-full bg-sakura px-3 py-1.5 text-sakura-foreground" title="Streak harian"><Flame className="size-4" aria-hidden="true" /><span className="sr-only">Streak:</span>{profile.current_streak}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5" title="Total XP"><Zap className="size-4 text-brand" aria-hidden="true" />{profile.total_xp.toLocaleString("id-ID")}<span className="sr-only"> XP</span></span>
            <MusicToggle />
            <SoundToggle />
            <ThemeToggle />
            <Link href="/settings" className="hidden size-9 place-items-center rounded-full bg-primary text-primary-foreground sm:grid" aria-label={`Profil ${profile.display_name}`}>{profile.display_name.slice(0, 1).toUpperCase()}</Link>
          </div>
        </header>
        <div className="border-b bg-card/60 lg:hidden"><AppNav variant="bar" /></div>
        <BgmPlayer />
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      </div>
    </div>
  );
}
