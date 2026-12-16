"use client";
import { useAnimate, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Bilah progres tipis di atas layar saat berpindah halaman. App Router tidak punya event navigasi,
 * jadi bilah dimulai saat tautan internal diklik dan diselesaikan ketika pathname berubah.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const active = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = scope.current;
    if (!active.current || !el) return;
    active.current = false;
    if (timer.current) clearTimeout(timer.current);
    void (async () => {
      await animate(el, { scaleX: 1 }, { duration: 0.2 });
      await animate(el, { opacity: 0 }, { duration: 0.3 });
      await animate(el, { scaleX: 0 }, { duration: 0 });
    })();
  }, [pathname, animate, scope]);

  useEffect(() => {
    if (reduce) return;
    const onClick = (e: MouseEvent) => {
      const el = scope.current;
      if (!el || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      active.current = true;
      void animate(el, { scaleX: 0.85, opacity: 1 }, { duration: 8, ease: "easeOut" });
      if (timer.current) clearTimeout(timer.current);
      // Jaring pengaman bila navigasi dibatalkan atau gagal.
      timer.current = setTimeout(() => { active.current = false; void animate(el, { opacity: 0 }, { duration: 0.3 }); }, 15000);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [reduce, animate, scope]);

  return <div ref={scope} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 origin-left bg-primary opacity-0" style={{ transform: "scaleX(0)" }} />;
}
