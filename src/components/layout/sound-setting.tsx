"use client";
import { Volume2, VolumeX } from "lucide-react";
import { useId, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isSfxEnabled, setSfxEnabled, sfx, subscribeSfx } from "@/lib/sfx";

/** Pengaturan efek suara. Berlaku langsung dan disimpan di perangkat ini (bukan di akun), jadi tidak ikut tombol Simpan. */
export function SoundSetting() {
  const id = useId();
  const on = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => true);
  return (
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <label htmlFor={id} className="flex items-center gap-2 font-bold">
            {on ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />} Efek suara
          </label>
          <p className="text-sm text-muted-foreground">Bunyi saat menjawab, membalik kartu, dan menyelesaikan pelajaran. Berlaku langsung dan disimpan di perangkat ini.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={!on} onClick={() => sfx.correct(3)}>Coba suara</Button>
          <input id={id} type="checkbox" role="switch" className="size-5" checked={on} onChange={(e) => { setSfxEnabled(e.target.checked); if (e.target.checked) sfx.tap(); }} />
        </div>
      </div>
    </Card>
  );
}
