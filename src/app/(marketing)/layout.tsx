import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2">Lewati ke konten</a>
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />
          <nav aria-label="Utama" className="hidden items-center gap-6 text-sm font-semibold md:flex">
            <Link href="/#features" className="hover:text-primary">Fitur</Link>
            <Link href="/#path" className="hover:text-primary">Jalur belajar</Link>
            <Link href="/#how" className="hover:text-primary">Cara kerja</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Button asChild size="sm"><Link href="/dashboard">Buka dashboard</Link></Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href="/login">Masuk</Link></Button>
                <Button asChild size="sm"><Link href="/register">Mulai gratis</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="border-t bg-muted/60">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="text-sm text-muted-foreground">Learn Japanese, One Step at a Time.</p>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-bold">Tentang Manabii</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link className="hover:text-foreground" href="/#features">Fitur</Link></li>
              <li><Link className="hover:text-foreground" href="/#path">Jalur belajar</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-bold">Sumber belajar</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link className="hover:text-foreground" href="/register">Hiragana & Katakana</Link></li>
              <li><Link className="hover:text-foreground" href="/register">Kosakata N5</Link></li>
              <li><Link className="hover:text-foreground" href="/register">Tata bahasa N5</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-bold">Legal</h2>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link className="hover:text-foreground" href="/privacy">Kebijakan Privasi</Link></li>
              <li><Link className="hover:text-foreground" href="/terms">Ketentuan Layanan</Link></li>
            </ul>
          </div>
        </div>
        <p className="border-t py-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Manabii. Data goresan kanji: KanjiVG (CC BY-SA 3.0).
        </p>
      </footer>
    </>
  );
}
