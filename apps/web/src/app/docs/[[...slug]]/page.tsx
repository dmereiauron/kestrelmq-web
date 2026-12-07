import * as React from "react";
import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocsBody } from "fumadocs-ui/layouts/docs/page";
import { getBreadcrumbItems } from "fumadocs-core/breadcrumb";
import { findNeighbour } from "fumadocs-core/page-tree";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { PUBLIC_SITE_URL } from "@/lib/site-url";
import { source } from "@/lib/source";
import { getMDXComponents } from "@/mdx-components";
import { DocsMobileSectionStrip } from "@/components/docs/docs-shell";
import {
  DocsDesktopToc,
  DocsMobileTocBar,
  DocsTocProvider,
} from "@/components/docs/docs-toc";
import { cn } from "@kestrelmq/ui/lib/utils";

function resolveDocFilePath(
  pagePath: string | undefined,
  slug: string[] | undefined
): string {
  const cleaned = pagePath?.replace(/^\/+/, "");
  if (cleaned && cleaned.length > 0) {
    return cleaned.endsWith(".mdx") || cleaned.endsWith(".md")
      ? cleaned
      : `${cleaned}.mdx`;
  }
  return slug && slug.length > 0 ? `${slug.join("/")}.mdx` : "index.mdx";
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(
  props: PageProps<"/docs/[[...slug]]">
): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  return {
    title: `${page.data.title} — KestrelMQ Docs`,
    description: page.data.description,
    alternates: { canonical: `${PUBLIC_SITE_URL}${page.url}` },
  };
}

export default async function DocsArticlePage(
  props: PageProps<"/docs/[[...slug]]">
) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const toc = page.data.toc ?? [];
  const accent =
    page.data.accent ??
    (page.url.startsWith("/docs/mcp") ? "cyan" : "amber");

  const folderCrumbs = getBreadcrumbItems(page.url, source.pageTree, {
    includePage: false,
  });
  const sectionLabel =
    folderCrumbs.length > 0
      ? String(folderCrumbs[0]?.name ?? "Getting Started")
      : "Getting Started";

  const neighbours = findNeighbour(source.pageTree, page.url);

  const updated = page.data.updated ?? "Updated 2026-11-28";
  const readTime = page.data.readTime ?? "~4 min read";
  const badge = page.data.badge;

  return (
    <DocsTocProvider toc={toc}>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          accent === "cyan" && "kestrel-docs-mcp"
        )}
      >
        {/* Mobile Compact TOC & Quick Section Strip */}
        <DocsMobileTocBar toc={toc} accent={accent} />
        <Suspense
          fallback={
            <div className="h-[45px] border-b border-border bg-bg-base lg:hidden" />
          }
        >
          <DocsMobileSectionStrip />
        </Suspense>

        {/* Center Article + Right Desktop TOC */}
        <div className="flex min-w-0 flex-1">
          <article className="flex min-w-0 flex-1 flex-col gap-[18px] px-5 pt-7 pb-9 sm:px-8 lg:gap-[22px] lg:px-12 lg:pt-9 lg:pb-12">
            {/* Mobile Crumbs */}
            <div className="font-sans text-[11.5px] text-text-muted sm:hidden">
              Docs / {sectionLabel}
            </div>

            {/* Desktop Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-2 font-sans text-xs sm:flex"
            >
              <Link
                href="/docs"
                className="text-text-muted transition-colors hover:text-text-primary"
              >
                Docs
              </Link>
              <span aria-hidden="true" className="text-text-muted">
                /
              </span>
              <span className="text-text-muted">{sectionLabel}</span>
              <span aria-hidden="true" className="text-text-muted">
                /
              </span>
              <span className="truncate text-text-secondary">
                {page.data.title}
              </span>
            </nav>

            {/* Page Title & Lead */}
            <div className="flex flex-col gap-3.5">
              <h1 className="font-sans text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-text-primary lg:text-[36px]">
                {page.data.title}
              </h1>

              {page.data.description && (
                <p className="max-w-[760px] font-sans text-[14px] leading-[1.7] text-text-secondary lg:text-[16px]">
                  {page.data.description}
                </p>
              )}
            </div>

            {/* Operational Meta Chips */}
            <div className="flex flex-wrap items-center gap-2 lg:gap-[9px]">
              <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-[9px] py-1 font-mono text-[10px] text-text-secondary lg:text-[10.5px]">
                {updated}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-[9px] py-1 font-mono text-[10px] text-text-secondary lg:text-[10.5px]">
                {readTime}
              </span>
              {badge && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[6px] border px-[9px] py-1 font-mono text-[10px] lg:text-[10.5px]",
                    accent === "cyan"
                      ? "border-accent-agent-border bg-accent-agent-bg text-accent-agent"
                      : "border-border bg-bg-elevated text-text-secondary"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      accent === "cyan" ? "bg-accent-agent" : "bg-dot-ok"
                    )}
                  />
                  {badge}
                </span>
              )}
            </div>

            <div className="h-px w-full bg-border" />

            {/* MDX Article Content */}
            <DocsBody className="kestrel-docs-prose max-w-none">
              <MDX components={getMDXComponents()} />
            </DocsBody>

            {/* Previous / Next Pager */}
            {(neighbours.previous || neighbours.next) && (
              <nav
                aria-label="Pagination"
                className="grid grid-cols-1 gap-2.5 pt-3 sm:grid-cols-2 sm:gap-4"
              >
                {neighbours.previous ? (
                  <Link
                    href={neighbours.previous.url}
                    className="group flex items-center gap-2.5 rounded-[10px] border border-border bg-bg-card px-3.5 py-3 transition-colors hover:border-ring hover:bg-bg-hover sm:px-4 sm:py-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronLeft className="size-[15px] shrink-0 text-text-muted transition-transform group-hover:-translate-x-0.5 group-hover:text-text-primary" />
                    <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                      <span className="font-sans text-[10.5px] text-text-muted sm:text-[11px]">
                        Previous
                      </span>
                      <span className="truncate font-sans text-[13px] font-semibold text-text-primary sm:text-[13.5px]">
                        {neighbours.previous.name}
                      </span>
                    </div>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {neighbours.next ? (
                  <Link
                    href={neighbours.next.url}
                    className="group flex items-center gap-2.5 rounded-[10px] border border-border bg-bg-card px-3.5 py-3 transition-colors hover:border-ring hover:bg-bg-hover sm:justify-end sm:px-4 sm:py-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ChevronRight className="size-[14px] shrink-0 text-text-muted sm:hidden" />
                    <div className="flex min-w-0 flex-1 flex-col gap-[3px] sm:text-right">
                      <span className="font-sans text-[10.5px] text-text-muted sm:text-[11px]">
                        Next
                      </span>
                      <span className="truncate font-sans text-[13px] font-semibold text-text-primary sm:text-[13.5px]">
                        {neighbours.next.name}
                      </span>
                    </div>
                    <ChevronRight className="hidden size-[15px] shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-text-primary sm:block" />
                  </Link>
                ) : null}
              </nav>
            )}
          </article>

          {/* Right Column: Desktop TOC + Edit Links */}
          <DocsDesktopToc
            toc={toc}
            filePath={resolveDocFilePath(page.path, params.slug)}
            accent={accent}
          />
        </div>
      </div>
    </DocsTocProvider>
  );
}
