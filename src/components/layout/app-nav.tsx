"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { APP_NAV } from "@/lib/constants/site";
import { cn } from "@/lib/utils/cn";

export function AppNav({ variant }: { variant: "sidebar" | "bar" }) {
  const pathname = usePathname();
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
              "flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors",
              variant === "bar" && "shrink-0 flex-col gap-1 px-3 py-2 text-xs",
              active ? "bg-primary text-primary-foreground" : "text-foreground/80 hover:bg-muted",
            )}
          >
            <Icon name={item.icon} className="size-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
