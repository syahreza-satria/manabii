import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/privacy", "/terms"], disallow: ["/dashboard", "/learn", "/vocabulary", "/grammar", "/practice", "/review", "/jlpt", "/statistics", "/settings", "/leaderboard", "/auth/"] },
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
