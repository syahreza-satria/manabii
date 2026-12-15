"use client";
import { Music, Volume2, VolumeX } from "lucide-react";
import { useId, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getBgmVolume, isBgmEnabled, setBgmEnabled, setBgmVolume, subscribeBgm } from "@/lib/bgm";
import { getSfxVolume, isSfxEnabled, setSfxEnabled, setSfxVolume, sfx, subscribeSfx } from "@/lib/sfx";

function VolumeSlider({ id, label, value, disabled, onChange, onCommit }: { id: string; label: string; value: number; disabled: boolean; onChange: (v: number) => void; onCommit?: () => void }) {
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="w-20 shrink-0 text-sm text-muted-foreground">{label}</label>
      <input id={id} type="range" min={0} max={100} step={5} value={pct} disabled={disabled} className="h-2 flex-1 accent-primary disabled:opacity-50"
        aria-valuetext={`${pct} persen`} onChange={(e) => onChange(Number(e.target.value) / 100)} onPointerUp={onCommit} onKeyUp={onCommit} />
      <output htmlFor={id} className="w-10 text-right text-sm font-semibold tabular-nums">{pct}%</output>
    </div>
  );
}

/** Pengaturan suara. Berlaku langsung dan disimpan di perangkat ini (bukan di akun), jadi tidak ikut tombol Simpan. */
export function SoundSetting() {
  const id = useId();
  const sfxOn = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => true);
  const sfxVol = useSyncExternalStore(subscribeSfx, getSfxVolume, () => 0.8);
  const bgmOn = useSyncExternalStore(subscribeBgm, isBgmEnabled, () => false);
  const bgmVol = useSyncExternalStore(subscribeBgm, getBgmVolume, () => 0.7);
  return (
    <Card className="space-y-5 p-5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <label htmlFor={`${id}-sfx`} className="flex items-center gap-2 font-bold">
              {sfxOn ? <Volume2 className="size-5" aria-hidden="true" /> : <VolumeX className="size-5" aria-hidden="true" />} Efek suara
            </label>
            <p className="text-sm text-muted-foreground">Bunyi saat menjawab, membalik kartu, dan menyelesaikan pelajaran. Berlaku langsung dan disimpan di perangkat ini.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={!sfxOn} onClick={() => sfx.correct(3)}>Coba suara</Button>
            <input id={`${id}-sfx`} type="checkbox" role="switch" className="size-5" checked={sfxOn} onChange={(e) => { setSfxEnabled(e.target.checked); if (e.target.checked) sfx.tap(); }} />
          </div>
        </div>
        <VolumeSlider id={`${id}-sfx-vol`} label="Volume" value={sfxVol} disabled={!sfxOn} onChange={setSfxVolume} onCommit={() => sfx.correct(1)} />
      </div>

      <div className="space-y-3 border-t pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <label htmlFor={`${id}-bgm`} className="flex items-center gap-2 font-bold"><Music className="size-5" aria-hidden="true" /> Musik latar</label>
            <p className="text-sm text-muted-foreground">Musik instrumental lembut yang dibuat langsung di browser. Mati secara bawaan dan berhenti saat tab disembunyikan.</p>
          </div>
          <input id={`${id}-bgm`} type="checkbox" role="switch" className="size-5" checked={bgmOn} onChange={(e) => setBgmEnabled(e.target.checked)} />
        </div>
        <VolumeSlider id={`${id}-bgm-vol`} label="Volume" value={bgmVol} disabled={!bgmOn} onChange={setBgmVolume} />
      </div>
    </Card>
  );
}
