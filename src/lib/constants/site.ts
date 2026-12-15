export const SITE = {
  name: "Manabii",
  nameJa: "まなび",
  tagline: "Learn Japanese, One Step at a Time.",
  description:
    "Manabii adalah platform belajar bahasa Jepang interaktif: pelajaran terstruktur, kosakata, tata bahasa, kanji, flashcard SRS, dan persiapan JLPT.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export const APP_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "layout-dashboard" },
  { href: "/learn", label: "Belajar", icon: "map" },
  { href: "/vocabulary", label: "Kosakata", icon: "book-open" },
  { href: "/grammar", label: "Tata bahasa", icon: "list-checks" },
  { href: "/practice", label: "Latihan", icon: "pen-line" },
  { href: "/review", label: "Review", icon: "repeat" },
  { href: "/jlpt", label: "JLPT", icon: "graduation-cap" },
  { href: "/statistics", label: "Statistik", icon: "bar-chart-3" },
  { href: "/settings", label: "Pengaturan", icon: "settings" },
] as const;

export const DAILY_GOALS = [5, 10, 15, 20, 30] as const;
export const PROFICIENCY_LEVELS = ["beginner", "N5", "N4", "N3", "N2", "N1"] as const;
