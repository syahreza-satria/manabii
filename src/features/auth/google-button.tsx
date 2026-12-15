"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { googleLoginAction } from "./actions";

export function GoogleButton({ next }: { next?: string }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" className="w-full" disabled={pending} onClick={() => start(async () => setError((await googleLoginAction(next)).error))}>
        Lanjutkan dengan Google
      </Button>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}
