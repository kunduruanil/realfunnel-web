import type { MetadataRoute } from "next";
import { PATHS, SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.map((p) => ({ url: p === "/" ? SITE : SITE + p, lastModified: "2026-12-21" }));
}
