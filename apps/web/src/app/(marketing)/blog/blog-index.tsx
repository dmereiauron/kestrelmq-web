"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { cn } from "@kestrelmq/ui/lib/utils";

export interface BlogCardData {
  slug: string;
  url: string;
  title: string;
  description: string;
  dateLabel: string;
  tags: string[];
  readingMinutes: number;
}

export function BlogIndex({ posts }: { posts: BlogCardData[] }) {
  const [active, setActive] = React.useState<string | null>(null);
  const tags = React.useMemo(
    () => Array.from(new Set(posts.flatMap((p) => p.tags))).sort(),
    [posts]
  );
  const visible = active ? posts.filter((p) => p.tags.includes(active)) : posts;

  return (
    <div className="flex flex-col gap-8">
      <div
        role="group"
        aria-label="Filter articles by tag"
        className="flex flex-wrap items-center gap-2"
      >
        {[null, ...tags].map((tag) => (
          <button
            key={tag ?? "all"}
            type="button"
            aria-pressed={active === tag}
            onClick={() => setActive(tag)}
            className={cn(
              "rounded-[6px] border px-2.5 py-1 font-mono text-[11px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              active === tag
                ? "border-accent-primary bg-bg-elevated text-accent-primary"
                : "border-border bg-bg-card text-text-secondary hover:bg-bg-hover hover:text-text-primary"
            )}
          >
            {tag ?? "All"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((post) => (
          <Link
            key={post.slug}
            href={post.url}
            className="group flex flex-col gap-3 rounded-[12px] border border-border bg-bg-card p-5 outline-none transition-colors hover:border-ring hover:bg-bg-hover focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-text-muted">
              <time>{post.dateLabel}</time>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" />
                {post.readingMinutes} min read
              </span>
            </div>
            <h2 className="font-sans text-[17px] font-semibold leading-snug tracking-[-0.01em] text-text-primary">
              {post.title}
            </h2>
            <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary">
              {post.description}
            </p>
            <div className="mt-auto flex items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-text-secondary"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <ArrowRight className="size-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-text-primary" />
            </div>
          </Link>
        ))}
      </div>

      {visible.length === 0 && (
        <p className="font-sans text-[14px] text-text-secondary">
          No articles match this tag yet.
        </p>
      )}

      <Link
        href="/docs"
        className="inline-flex items-center gap-2 self-start font-sans text-[13.5px] font-medium text-accent-primary hover:underline"
      >
        <BookOpen className="size-4" />
        Looking for reference material? Read the docs
      </Link>
    </div>
  );
}
