import {
  Award, BarChart3, BookOpen, Flame, GraduationCap, Languages, LayoutDashboard, ListChecks, Map, PenLine, Repeat, Settings, Sparkles, Trophy,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  award: Award, "bar-chart-3": BarChart3, "book-open": BookOpen, flame: Flame, "graduation-cap": GraduationCap, languages: Languages,
  "layout-dashboard": LayoutDashboard, "list-checks": ListChecks, map: Map, "pen-line": PenLine, repeat: Repeat, settings: Settings,
  sparkles: Sparkles, trophy: Trophy,
};

/** Ikon berdasarkan nama (untuk data dari database/konstanta). */
export function Icon({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? Award;
  return <Cmp className={className} aria-hidden="true" />;
}
