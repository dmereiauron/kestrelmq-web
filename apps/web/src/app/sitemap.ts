import type { MetadataRoute } from "next";
import { source } from "@/lib/source";
import { PUBLIC_SITE_URL } from "@/lib/site-url";

const DEFAULT_LAST_MODIFIED = "2026-11-30";

function parseUpdatedDate(updated?: string): string {
  if (!updated) return DEFAULT_LAST_MODIFIED;
  const isoMatch = /\d{4}-\d{2}-\d{2}/.exec(updated);
  return isoMatch ? isoMatch[0] : DEFAULT_LAST_MODIFIED;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const marketingRoutes: MetadataRoute.Sitemap = [
    {
      url: PUBLIC_SITE_URL,
      lastModified: DEFAULT_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${PUBLIC_SITE_URL}/about`,
      lastModified: DEFAULT_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${PUBLIC_SITE_URL}/security`,
      lastModified: DEFAULT_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${PUBLIC_SITE_URL}/privacy`,
      lastModified: DEFAULT_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.6,
    },
    {
      url: `${PUBLIC_SITE_URL}/terms`,
      lastModified: DEFAULT_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.6,
    },
  ];

  const docRoutes: MetadataRoute.Sitemap = source.getPages().map((page) => ({
    url: `${PUBLIC_SITE_URL}${page.url}`,
    lastModified: parseUpdatedDate(page.data.updated),
    changeFrequency: "weekly",
    priority: page.url === "/docs" ? 0.9 : 0.7,
  }));

  return [...marketingRoutes, ...docRoutes];
}
