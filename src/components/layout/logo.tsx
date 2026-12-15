import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-extrabold tracking-tight" aria-label="Manabii — beranda">
      <span lang="ja" className="grid size-9 place-items-center rounded-xl bg-primary font-serif-jp text-lg text-primary-foreground">学</span>
      <span className="text-xl">Manabii</span>
    </Link>
  );
}
