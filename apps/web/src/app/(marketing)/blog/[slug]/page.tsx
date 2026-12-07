import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocsBody } from "fumadocs-ui/layouts/docs/page";
import { ArrowLeft, ArrowRight, Clock, User } from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import { DASHBOARD_URL, siteConfig } from "@kestrelmq/ui/config/site";
import { blogSource } from "@/lib/source";
import { formatPostDate, getAllPosts, getRelatedPosts } from "@/lib/blog";
import { getSiteUrl } from "@/lib/site-url";
import { getMDXComponents } from "@/mdx-components";

export function generateStaticParams() {
  return blogSource.getPages().map((p) => ({ slug: p.slugs.join("/") }));
}

export async function generateMetadata(
  props: PageProps<"/blog/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const page = blogSource.getPage([slug]);
  if (!page) notFound();

  const url = `${getSiteUrl()}/blog/${slug}`;
  const { title, description, date, updated, author, tags } = page.data;
  return {
    title,
    description,
    authors: [{ name: author }],
    keywords: tags,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      siteName: "KestrelMQ",
    images: [{ url: `${getSiteUrl()}/opengraph-image`, width: 1200, height: 630, alt: "KestrelMQ" }],
      publishedTime: date,
      modifiedTime: updated ?? date,
      authors: [author],
      tags,
    },
    twitter: { card: "summary_large_image", images: [`${getSiteUrl()}/opengraph-image`], title, description },
  };
}

export default async function BlogArticlePage(props: PageProps<"/blog/[slug]">) {
  const { slug } = await props.params;
  const page = blogSource.getPage([slug]);
  if (!page) notFound();

  const MDX = page.data.body;
  const toc = page.data.toc ?? [];
  const post = getAllPosts().find((p) => p.slug === slug);
  const related = getRelatedPosts(slug, page.data.tags);
  const url = `${getSiteUrl()}/blog/${slug}`;
  const { title, description, date, updated, author, tags, faq } = page.data;

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: title,
      description,
      datePublished: date,
      dateModified: updated ?? date,
      keywords: tags.join(", "),
      mainEntityOfPage: url,
      url,
      author: {
        "@type": "Organization",
        name: author,
        url: siteConfig.coreRepoUrl,
      },
      publisher: {
        "@type": "Organization",
        name: siteConfig.name,
        url: getSiteUrl(),
      },
    },
  ];
  if (faq.length > 0) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1180px] px-5 py-10 sm:px-8 lg:py-14">
      {jsonLd.map((block, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(block).replace(/</g, "\\u003c"),
          }}
        />
      ))}

      <Link
        href="/blog"
        className="mb-6 inline-flex items-center gap-1.5 font-sans text-[13px] text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="size-3.5" />
        All articles
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_240px]">
        <article className="flex min-w-0 max-w-[780px] flex-col gap-6">
          <header className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary"
                >
                  {t}
                </span>
              ))}
            </div>
            <h1 className="font-sans text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-text-primary lg:text-[38px]">
              {title}
            </h1>
            <p className="font-sans text-[15px] leading-[1.7] text-text-secondary lg:text-[16.5px]">
              {description}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <User className="size-3" />
                {author}
              </span>
              <time dateTime={date}>{formatPostDate(date)}</time>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3" />
                {post?.readingMinutes ?? 5} min read
              </span>
            </div>
          </header>

          <div className="h-px w-full bg-border" />

          <DocsBody className="kestrel-docs-prose max-w-none">
            <MDX components={getMDXComponents()} />
          </DocsBody>

          <aside className="flex items-start gap-4 rounded-[12px] border border-border bg-bg-card p-5">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-bg-elevated font-sans text-[14px] font-semibold text-accent-primary">
              KQ
            </div>
            <div className="flex flex-col gap-1">
              <p className="font-sans text-[14px] font-semibold text-text-primary">
                {author}
              </p>
              <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
                Maintained in public by{" "}
                <a
                  href="https://github.com/dmereiauron"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-accent-primary hover:underline"
                >
                  @dmereiauron
                </a>{" "}
                under the MIT License. Engineering write-ups on PostgreSQL
                outboxes, BullMQ workers, HMAC secret rotation, and outbound
                network security.
              </p>
              <a
                href={siteConfig.coreRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-sans text-[13px] text-accent-primary hover:underline"
              >
                github.com/dmereiauron/kestrelmq
              </a>
            </div>
          </aside>

          <section className="flex flex-col items-start gap-3 rounded-[12px] border border-[#F59E0B]/25 bg-bg-card p-6">
            <h2 className="font-sans text-[18px] font-semibold text-text-primary">
              Self-host KestrelMQ in five minutes
            </h2>
            <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary">
              MIT-licensed NestJS, PostgreSQL, and BullMQ stack. Boot locally
              with Docker Compose or create a free Cloud workspace.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button nativeButton={false} render={<Link href="/docs/getting-started/docker-quickstart" />}>
                Docker quickstart
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                nativeButton={false}
                render={<a href={`${DASHBOARD_URL}/register`} />}
              >
                Get started
              </Button>
            </div>
          </section>

          {related.length > 0 && (
            <section aria-labelledby="related-heading" className="flex flex-col gap-3">
              <h2
                id="related-heading"
                className="font-sans text-[16px] font-semibold text-text-primary"
              >
                Related articles
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {related.map((r) => (
                  <Link
                    key={r.slug}
                    href={r.url}
                    className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-bg-card p-3.5 transition-colors hover:border-ring hover:bg-bg-hover"
                  >
                    <span className="font-sans text-[13px] font-semibold leading-snug text-text-primary">
                      {r.title}
                    </span>
                    <span className="font-mono text-[10.5px] text-text-muted">
                      {r.readingMinutes} min read
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        <aside className="hidden lg:block">
          <nav
            aria-label="Table of contents"
            className="sticky top-24 flex flex-col gap-2"
          >
            <p className="font-mono text-[10.5px] text-text-muted">ON THIS PAGE</p>
            <ul className="flex flex-col gap-0.5 border-l border-border">
              {toc.map((item) => (
                <li key={item.url}>
                  <a
                    href={item.url}
                    style={{ paddingLeft: `${12 + Math.max(0, item.depth - 2) * 12}px` }}
                    className="block min-h-6 py-1 font-sans text-[12.5px] leading-snug text-text-secondary hover:text-text-primary"
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ul>
            <Link
              href="/docs"
              className="mt-3 min-h-6 py-1 font-sans text-[12.5px] text-accent-primary hover:underline"
            >
              Browse the docs →
            </Link>
          </nav>
        </aside>
      </div>
    </div>
  );
}
