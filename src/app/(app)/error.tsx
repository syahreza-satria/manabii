"use client";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="space-y-4">
      <ErrorState message={process.env.NODE_ENV === "development" ? error.message : "Silakan coba lagi. Jika masalah berlanjut, muat ulang halaman."} />
      <Button onClick={reset}>Coba lagi</Button>
    </div>
  );
}
