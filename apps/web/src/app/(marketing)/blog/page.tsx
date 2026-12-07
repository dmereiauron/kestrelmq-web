import type { Metadata } from "next";
import { getAllPosts, formatPostDate } from "@/lib/blog";
import { getSiteUrl } from "@/lib/site-url";
import { BlogIndex } from "./blog-index";

const TITLE = "KestrelMQ Engineering Blog";
const DESCRIPTION =
  "Notes on PostgreSQL transactional outboxes, BullMQ retry schedules, DNS-pinned SSRF guards, zero-downtime HMAC rotation, and running KestrelMQ in production.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${getSiteUrl()}/blog` },
  openGraph: {
    type: "website",
    title: TITLE,
    description: DESCRIPTION,
    url: `${getSiteUrl()}/blog`,
    siteName: "KestrelMQ",
    images: [{ url: `${getSiteUrl()}/opengraph-image`, width: 1200, height: 630, alt: "KestrelMQ" }],
  },
  twitter: { card: "summary_large_image", images: [`${getSiteUrl()}/opengraph-image`], title: TITLE, description: DESCRIPTION },
};

export default function BlogIndexPage() {
  const posts = getAllPosts().map((p) => ({
    slug: p.slug,
    url: p.url,
    title: p.title,
    description: p.description,
    dateLabel: formatPostDate(p.date),
    tags: p.tags,
    readingMinutes: p.readingMinutes,
  }));

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-10 px-5 py-12 sm:px-8 lg:py-16">
      <header className="flex flex-col gap-3">
        <span className="font-mono text-[11px] text-accent-primary">
          ENGINEERING BLOG
        </span>
        <h1 className="font-sans text-[30px] font-semibold tracking-[-0.02em] text-text-primary lg:text-[40px]">
          Engineering notes on webhook delivery
        </h1>
        <p className="max-w-[680px] font-sans text-[15px] leading-[1.7] text-text-secondary">
          {DESCRIPTION}
        </p>
      </header>
      <BlogIndex posts={posts} />
    </div>
  );
}
