import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/login", "/register", "/privacy", "/terms"].map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: p ? "yearly" : "weekly", priority: p ? 0.3 : 1 }));
}
