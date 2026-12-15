"use client";
import { useEffect, useSyncExternalStore } from "react";
import { isBgmEnabled, startBgm, stopBgm, subscribeBgm } from "@/lib/bgm";

/** Menjalankan musik latar sesuai pilihan pengguna; dijeda saat tab tidak terlihat. Tidak merender apa pun. */
export function BgmPlayer() {
  const on = useSyncExternalStore(subscribeBgm, isBgmEnabled, () => false);
  useEffect(() => {
    if (!on) { stopBgm(); return; }
    const sync = () => (document.hidden ? stopBgm() : startBgm());
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => { document.removeEventListener("visibilitychange", sync); stopBgm(); };
  }, [on]);
  return null;
}
