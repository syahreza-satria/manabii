"use client";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { APP_NAV } from "@/lib/constants/site";
import { cn } from "@/lib/utils/cn";

export function AppNav({ variant }: { variant: "sidebar" | "bar" }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  return (
    <nav aria-label="Navigasi aplikasi" className={variant === "sidebar" ? "flex flex-col gap-1" : "flex gap-1 overflow-x-auto px-2 py-2"}>
      {APP_NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors",
              variant === "bar" && "shrink-0 flex-col gap-1 px-3 py-2 text-xs",
              active ? "text-primary-foreground" : "text-foreground/80 hover:bg-muted",
            )}
          >
            {active ? <motion.span layoutId={`nav-pill-${variant}`} aria-hidden="true" className="absolute inset-0 rounded-2xl bg-primary" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 38 }} /> : null}
            <Icon name={item.icon} className="relative size-5" />
            <span className="relative">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
