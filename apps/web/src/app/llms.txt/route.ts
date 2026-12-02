import { getAllMarkdownPages, markdownUrl } from "@/lib/markdown";
import { getSiteUrl } from "@/lib/site-url";

export function GET() {
  const site = getSiteUrl();
  const line = (p: { title: string; url: string; description: string }) =>
    `- [${p.title}](${markdownUrl(p.url)}): ${p.description}`;
  const docs = getAllMarkdownPages("docs").map(line).join("\n");
  const posts = getAllMarkdownPages("blog").map(line).join("\n");

  const body = `# KestrelMQ

Publisher and maintainer: KestrelMQ Engineering (KestrelMQ Core Maintainers), https://github.com/dmereiauron/kestrelmq

> KestrelMQ is an open-source (MIT), self-hosted notification orchestration and guaranteed webhook delivery platform. Events are ingested over a REST API, routed by rules, and delivered to webhooks, email, Telegram and other channels with at-least-once semantics, retries, and a dead-letter queue.

## Pricing

- Self-hosted: $0, MIT licensed, unlimited.
- Cloud Free: $0, 10k deliveries/month.
- Cloud Pro: $39/month (or $29/month billed yearly), 500k deliveries/month.

## Architecture

- API gateway: NestJS service exposing \`/v1\` REST endpoints and a \`/mcp\` Model Context Protocol endpoint.
- Storage: PostgreSQL is the source of truth for events, deliveries, and delivery attempts (transactional outbox).
- Queues: Redis + BullMQ \`deliveries\` queue (concurrency 10), \`deliveries-dlq\` dead-letter queue, a \`maintenance\` queue, and an \`outbox-sweeper\` queue (60s repeatable job that re-enqueues PENDING deliveries stale for 30s).
- Workers: isolated BullMQ workers decrypt integration credentials (AES-256-GCM), render Handlebars templates, and call providers with a 10s timeout.
- Retries: exponential backoff 10s -> 1m -> 5m -> 30m -> 2h with ±10% jitter; 5 attempts by default; fatal 4xx fail immediately.
- Security: workspace-scoped SHA-256 API keys, HMAC-signed outbound webhooks (\`X-KestrelMQ-Timestamp\` + \`X-KestrelMQ-Signature: v1=<hex>\`, \`X-KestrelMQ-Delivery-Id\` / \`X-KestrelMQ-Event-Id\` for idempotency; \`POST /v1/workspaces/:id/rotate-secret\` keeps the previous secret for a grace window (\`gracePeriodHours\`, default 24 via \`SECRET_ROTATION_GRACE_HOURS\`, \`0\` = immediate) and emits \`v1=<new_hex>,v1=<old_hex>\` so receivers checking all \`v1=\` signatures rotate with zero downtime), SSRF protection for outbound requests.

## Core APIs

- \`POST /v1/events\`: ingest an event (supports \`idempotencyKey\`, \`deliverAt\`).
- \`GET /v1/deliveries/:id\`: delivery detail with attempts.
- \`POST /v1/deliveries/:id/replay\`: replay a FAILED delivery with a fresh retry budget.
- \`POST /v1/deliveries/:id/cancel\`: cancel an uncompleted delivery.
- TypeScript SDK: \`@kestrelmq/sdk\` on npm.

## Self-hosted setup

- Clone https://github.com/dmereiauron/kestrelmq, copy \`.env.example\` to \`.env\`.
- Run \`docker compose --profile prod up -d --build\` (postgres, redis, api, worker).
- Apply migrations: \`docker compose --profile prod exec api npm run prisma:migrate:deploy\`.
- Guide: ${site}/docs/getting-started/docker-quickstart

## Key Endpoints & MCP

- API: https://api.kestrelmq.dev
- MCP: https://api.kestrelmq.dev/mcp (6 tools, 2 resources)
- SDK: \`@kestrelmq/sdk\` (${"https://www.npmjs.com/package/@kestrelmq/sdk"})
- Full text of all docs and posts: ${site}/llms-full.txt

Endpoint \`POST /mcp\` (stateless Streamable HTTP, \`Authorization: Bearer kmq_live_...\`). Tools: \`send_event\`, \`list_deliveries\`, \`inspect_delivery\`, \`replay_delivery\`, \`get_analytics_summary\`, \`toggle_inbound_source\` (6 total, strict Zod schemas). Resources: \`kestrelmq://schemas\`, \`kestrelmq://templates\`.
- Reference: ${site}/docs/mcp/mcp-server

## Documentation

${docs}

## Blog

${posts}

## Company and Trust

- [About](${site}/about): open-core philosophy, MIT license, and project background by KestrelMQ Engineering.
- [Security](${site}/security): security model and responsible disclosure.
- [Privacy Policy](${site}/privacy)
- [Terms of Service](${site}/terms)

## Optional

- Append \`.md\` to any docs/blog URL, or send \`Accept: text/markdown\`, to get Markdown.

- Source code: https://github.com/dmereiauron/kestrelmq
- Sitemap: ${site}/sitemap.xml
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
