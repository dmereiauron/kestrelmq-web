import { blogSource, source } from "@/lib/source";
import { getSiteUrl } from "@/lib/site-url";

type Kind = "docs" | "blog";

interface MarkdownPage {
  kind: Kind;
  title: string;
  description: string;
  url: string;
  date?: string;
  updated?: string;
  getText: (type: "raw" | "processed") => Promise<string>;
}

function toPage(kind: Kind, page: ReturnType<typeof source.getPages>[number]): MarkdownPage {
  const data = page.data as unknown as {
    title: string;
    description?: string;
    date?: string;
    updated?: string;
    getText: MarkdownPage["getText"];
  };
  return {
    kind,
    title: data.title,
    description: data.description ?? "",
    url: page.url,
    date: data.date,
    updated: data.updated,
    getText: data.getText,
  };
}

export function getAllMarkdownPages(kind: Kind): MarkdownPage[] {
  const pages = (kind === "docs" ? source : blogSource).getPages();
  const mapped = pages.map((p) => toPage(kind, p as never));
  if (kind === "blog") {
    mapped.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  }
  return mapped;
}

export function getMarkdownPage(kind: Kind, slug: string[]): MarkdownPage | null {
  const page = (kind === "docs" ? source : blogSource).getPage(slug);
  return page ? toPage(kind, page as never) : null;
}

export function markdownUrl(url: string): string {
  return `${getSiteUrl()}${url === "/docs" ? "/docs/index" : url}.md`;
}

function yamlString(v: string): string {
  return JSON.stringify(v);
}

/** Clean Markdown body (no frontmatter) for a page. */
export async function getMarkdownBody(page: MarkdownPage): Promise<string> {
  return (await page.getText("processed")).trim();
}

/** Full standalone Markdown document with frontmatter + canonical URL. */
export async function renderMarkdownDocument(page: MarkdownPage): Promise<string> {
  const canonical = `${getSiteUrl()}${page.url}`;
  const fm = [
    "---",
    `title: ${yamlString(page.title)}`,
    page.description ? `description: ${yamlString(page.description)}` : null,
    `canonical: ${canonical}`,
    page.date ? `date: ${page.date}` : null,
    page.updated ? `updated: ${page.updated}` : null,
    "---",
  ]
    .filter(Boolean)
    .join("\n");
  return `${fm}\n\n# ${page.title}\n\n${await getMarkdownBody(page)}\n`;
}

export const MARKDOWN_HEADERS = {
  "Content-Type": "text/markdown; charset=utf-8",
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
  Vary: "Accept",
  "X-Content-Type-Options": "nosniff",
} as const;
