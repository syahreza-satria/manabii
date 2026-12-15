import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { HeroIllustration } from "@/components/layout/hero-illustration";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main id="main" className="flex flex-col px-6 py-6">
        <div className="flex items-center justify-between"><Logo /><ThemeToggle /></div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
      </main>
      <aside className="relative hidden items-center justify-center bg-sakura/50 lg:flex" aria-hidden="true">
        <div className="seigaiha absolute inset-0 text-brand opacity-[0.08]" />
        <HeroIllustration className="relative w-3/4 max-w-lg" />
      </aside>
    </div>
  );
}
