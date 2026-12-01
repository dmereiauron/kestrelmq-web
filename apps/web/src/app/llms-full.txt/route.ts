import { getSiteUrl } from "@/lib/site-url";
import {
  getAllMarkdownPages,
  getMarkdownBody,
} from "@/lib/markdown";

export async function GET() {
  const site = getSiteUrl();
  const pages = [...getAllMarkdownPages("docs"), ...getAllMarkdownPages("blog")];
  const sections = await Promise.all(
    pages.map(
      async (p) =>
        `# ${p.title}\n\nURL: ${site}${p.url}\n${p.description ? `\n> ${p.description}\n` : ""}\n${await getMarkdownBody(p)}`
    )
  );
  const body = `# KestrelMQ (full documentation)\n\nSource: ${site}/llms.txt\n\n---\n\n${sections.join("\n\n---\n\n")}\n`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
