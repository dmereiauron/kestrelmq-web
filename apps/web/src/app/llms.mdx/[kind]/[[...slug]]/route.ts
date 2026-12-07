import { notFound } from "next/navigation";
import { PUBLIC_SITE_URL } from "@/lib/site-url";
import {
  MARKDOWN_HEADERS,
  getAllMarkdownPages,
  getMarkdownPage,
  renderMarkdownDocument,
} from "@/lib/markdown";

const KINDS = ["docs", "blog"] as const;
type Kind = (typeof KINDS)[number];

export function generateStaticParams() {
  return KINDS.flatMap((kind) =>
    getAllMarkdownPages(kind).map((p) => ({
      kind,
      slug: p.url.split("/").filter(Boolean).slice(1),
    }))
  );
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ kind: string; slug?: string[] }> }
) {
  const { kind, slug = [] } = await ctx.params;
  if (!(KINDS as readonly string[]).includes(kind)) notFound();

  // Allow `/docs/index.md` as alias for the docs root, and strip a trailing .md/.mdx.
  const clean = slug.map((s, i) =>
    i === slug.length - 1 ? s.replace(/\.mdx?$/, "") : s
  );
  const lookup =
    kind === "docs" && clean.length === 1 && clean[0] === "index" ? [] : clean;

  const page = getMarkdownPage(kind as Kind, lookup);
  if (!page) notFound();

  return new Response(await renderMarkdownDocument(page), {
    headers: {
      ...MARKDOWN_HEADERS,
      Link: `<${PUBLIC_SITE_URL}${page.url}>; rel="canonical"`,
    },
  });
}
