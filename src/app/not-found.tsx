import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div className="space-y-4">
        <p lang="ja" className="font-serif-jp text-6xl text-brand">迷子</p>
        <h1 className="text-3xl font-extrabold">Halaman tidak ditemukan</h1>
        <p className="text-muted-foreground">Sepertinya kamu tersesat. Kembali ke jalur belajar yuk.</p>
        <Button asChild><Link href="/">Ke beranda</Link></Button>
      </div>
    </main>
  );
}
