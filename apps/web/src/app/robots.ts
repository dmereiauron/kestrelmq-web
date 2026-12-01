import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  if (process.env.DISABLE_INDEXING !== "false") {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
      sitemap: `${getSiteUrl()}/sitemap.xml`,
    };
  }
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
