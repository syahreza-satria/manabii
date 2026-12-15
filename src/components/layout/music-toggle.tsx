"use client";
import { Music } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { isBgmEnabled, setBgmEnabled, subscribeBgm } from "@/lib/bgm";

export function MusicToggle() {
  const on = useSyncExternalStore(subscribeBgm, isBgmEnabled, () => false);
  return (
    <Button variant="ghost" size="icon" aria-pressed={on} aria-label={on ? "Matikan musik latar" : "Nyalakan musik latar"} title={on ? "Musik latar: nyala" : "Musik latar: mati"}
      onClick={() => setBgmEnabled(!on)}>
      <span className="relative grid place-items-center">
        <Music className={on ? "" : "opacity-60"} />
        {on ? null : <span aria-hidden="true" className="absolute h-0.5 w-6 -rotate-45 rounded bg-current" />}
      </span>
    </Button>
  );
}
