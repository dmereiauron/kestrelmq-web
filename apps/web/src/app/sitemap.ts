import type { MetadataRoute } from "next";
import { blogSource, source } from "@/lib/source";
import { PUBLIC_SITE_URL } from "@/lib/site-url";

function parseUpdatedDate(updated?: string): string | undefined {
  if (!updated) return undefined;
  const isoMatch = /\d{4}-\d{2}-\d{2}/.exec(updated);
  return isoMatch && !Number.isNaN(Date.parse(isoMatch[0])) ? isoMatch[0] : undefined;
}

export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.DISABLE_INDEXING === "true") return [];

  const marketingRoutes: MetadataRoute.Sitemap = [
    {
      url: PUBLIC_SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${PUBLIC_SITE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${PUBLIC_SITE_URL}/security`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${PUBLIC_SITE_URL}/privacy`,
      changeFrequency: "yearly",
      priority: 0.6,
    },
    {
      url: `${PUBLIC_SITE_URL}/terms`,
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

  const blogPages = blogSource.getPages();
  const blogRoutes: MetadataRoute.Sitemap = [
    {
      url: `${PUBLIC_SITE_URL}/blog`,
      lastModified: blogPages.map((p) => parseUpdatedDate(p.data.updated ?? p.data.date)).filter((date): date is string => Boolean(date)).sort().at(-1),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...blogPages.map((page) => ({
      url: `${PUBLIC_SITE_URL}${page.url}`,
      lastModified: parseUpdatedDate(page.data.updated ?? page.data.date),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  return [...marketingRoutes, ...docRoutes, ...blogRoutes];
}
