import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import { RouteProgress } from "@/components/layout/route-progress";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { SITE } from "@/lib/constants/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const notoSansJp = Noto_Sans_JP({ subsets: ["latin"], variable: "--font-noto-sans-jp", display: "swap", preload: false });
const notoSerifJp = Noto_Serif_JP({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-noto-serif-jp", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} (${SITE.nameJa}) — ${SITE.tagline}`, template: `%s — ${SITE.name}` },
  description: SITE.description,
  openGraph: { type: "website", siteName: SITE.name, locale: "id_ID", title: SITE.name, description: SITE.description },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#E85D5D" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning className={`${inter.variable} ${notoSansJp.variable} ${notoSerifJp.variable}`}>
      <body className="min-h-dvh">
        <RouteProgress />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
