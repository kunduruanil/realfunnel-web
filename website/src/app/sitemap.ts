import type { MetadataRoute } from "next";
import { PATHS, POSTS, SITE, SITE_UPDATED } from "@/lib/site";

/** Pages that matter most for search: the home page, then the product and comparison pages. */
const PRIORITY: Record<string, number> = { "/": 1, "/builder-crm": 0.9, "/pricing": 0.9, "/real-estate-crm-hyderabad": 0.9 };
const LOW = new Set(["/privacy-policy", "/terms-of-service"]);

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((p) => {
    const post = POSTS.find((x) => p === `/blog/${x.slug}`);
    return {
      url: p === "/" ? SITE : SITE + p,
      lastModified: post?.date ?? SITE_UPDATED,
      changeFrequency: LOW.has(p) ? "yearly" : post ? "monthly" : "weekly",
      priority: PRIORITY[p] ?? (LOW.has(p) ? 0.3 : post ? 0.6 : 0.8),
    };
  });
}
