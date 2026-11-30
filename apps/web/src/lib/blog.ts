import fs from "node:fs";
import { blogSource } from "@/lib/source";

export interface BlogFaq {
  question: string;
  answer: string;
}

export interface BlogPost {
  slug: string;
  url: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  author: string;
  tags: string[];
  faq: BlogFaq[];
  readingMinutes: number;
}

/** Strip frontmatter and code fences' syntax noise, then count words at ~220 wpm. */
function estimateReadingMinutes(absolutePath: string | undefined): number {
  if (!absolutePath) return 5;
  try {
    const raw = fs.readFileSync(absolutePath, "utf8");
    const words = raw.replace(/^---[\s\S]*?---/, "").split(/\s+/).filter(Boolean)
      .length;
    return Math.max(1, Math.round(words / 220));
  } catch {
    return 5;
  }
}

export function getAllPosts(): BlogPost[] {
  return blogSource
    .getPages()
    .map((page) => ({
      slug: page.slugs.join("/"),
      url: page.url,
      title: page.data.title,
      description: page.data.description ?? "",
      date: page.data.date,
      updated: page.data.updated,
      author: page.data.author,
      tags: page.data.tags,
      faq: page.data.faq,
      readingMinutes: estimateReadingMinutes(
        (page as { absolutePath?: string }).absolutePath
      ),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getRelatedPosts(slug: string, tags: string[], limit = 3) {
  return getAllPosts()
    .filter((p) => p.slug !== slug)
    .map((p) => ({
      post: p,
      score: p.tags.filter((t) => tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.post);
}

export function formatPostDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
