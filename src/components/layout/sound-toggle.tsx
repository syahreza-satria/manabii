"use client";
import { Volume2, VolumeX } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { isSfxEnabled, setSfxEnabled, sfx, subscribeSfx } from "@/lib/sfx";

export function SoundToggle() {
  const on = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => true);
  return (
    <Button variant="ghost" size="icon" aria-pressed={on} aria-label={on ? "Matikan efek suara" : "Nyalakan efek suara"} title={on ? "Efek suara: nyala" : "Efek suara: mati"}
      onClick={() => { setSfxEnabled(!on); if (!on) sfx.tap(); }}>
      {on ? <Volume2 /> : <VolumeX />}
    </Button>
  );
}
