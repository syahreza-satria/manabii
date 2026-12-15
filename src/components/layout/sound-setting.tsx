"use client";
import { Music, Volume2, VolumeX } from "lucide-react";
import { useId, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isBgmEnabled, setBgmEnabled, subscribeBgm } from "@/lib/bgm";
import { isSfxEnabled, setSfxEnabled, sfx, subscribeSfx } from "@/lib/sfx";

/** Pengaturan efek suara. Berlaku langsung dan disimpan di perangkat ini (bukan di akun), jadi tidak ikut tombol Simpan. */
export function SoundSetting() {
  const id = useId();
  const on = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => true);
  const bgmId = useId();
  const music = useSyncExternalStore(subscribeBgm, isBgmEnabled, () => false);
  return (
    <Card className="space-y-5 p-5">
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
        <div>
          <label htmlFor={bgmId} className="flex items-center gap-2 font-bold"><Music className="size-5" aria-hidden="true" /> Musik latar</label>
          <p className="text-sm text-muted-foreground">Musik instrumental lembut yang dibuat langsung di browser. Mati secara bawaan dan berhenti saat tab disembunyikan.</p>
        </div>
        <input id={bgmId} type="checkbox" role="switch" className="size-5" checked={music} onChange={(e) => setBgmEnabled(e.target.checked)} />
      </div>
    </Card>
  );
}
