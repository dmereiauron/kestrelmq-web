import { getSiteUrl, NPM_SDK_URL, PYPI_SDK_URL } from "@/lib/site-url";
import {
  getAllMarkdownPages,
  getMarkdownBody,
} from "@/lib/markdown";

const SUMMARY = [
  "## At a glance",
  "",
  `- Official TypeScript SDK: \`@kestrelmq/sdk\` (\`npm install @kestrelmq/sdk\`, ${NPM_SDK_URL}).`,
  `- Official Python SDK: \`kestrelmq\` (\`pip install kestrelmq\`, ${PYPI_SDK_URL}): Python 3.10+, sync \`KestrelMQ\` and async \`AsyncKestrelMQ\` clients on \`httpx\`, \`verify_webhook_signature\` with secret rotation support.`,
  "- Self-host in 5 minutes: `./scripts/selfhost-up.sh` starts `docker-compose.selfhost.yml` (PostgreSQL, Redis, API on :8080, worker, dashboard on :3000).",
  "- Workspace System Alerts: dead-letter and quota alerts to Slack, Discord, Telegram or any HMAC-signed webhook.",
].join("\n");

export async function GET() {
  const site = getSiteUrl();
  const pages = [...getAllMarkdownPages("docs"), ...getAllMarkdownPages("blog")];
  const sections = await Promise.all(
    pages.map(
      async (p) =>
        `# ${p.title}\n\nURL: ${site}${p.url}\n${p.description ? `\n> ${p.description}\n` : ""}\n${await getMarkdownBody(p)}`
    )
  );
  const body = `# KestrelMQ (full documentation)\n\nSource: ${site}/llms.txt\n\n${SUMMARY}\n\n---\n\n${sections.join("\n\n---\n\n")}\n`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
