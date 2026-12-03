import { getAllMarkdownPages, markdownUrl } from "@/lib/markdown";
import {
  getSiteUrl,
  NPM_SDK_URL,
  PYPI_SDK_URL,
  PYTHON_SDK_SOURCE_URL,
  SELF_HOSTING_GUIDE_URL,
  TS_SDK_SOURCE_URL,
} from "@/lib/site-url";

export function GET() {
  const site = getSiteUrl();
  const line = (p: { title: string; url: string; description: string }) =>
    `- [${p.title}](${markdownUrl(p.url)}): ${p.description}`;
  const docs = getAllMarkdownPages("docs").map(line).join("\n");
  const posts = getAllMarkdownPages("blog").map(line).join("\n");

  const body = `# KestrelMQ

Publisher and maintainer: KestrelMQ Engineering (KestrelMQ Core Maintainers), https://github.com/dmereiauron/kestrelmq

> KestrelMQ is an open-source (MIT), self-hosted notification orchestration and guaranteed webhook delivery platform. Events are ingested over a REST API, routed by rules, and delivered to webhooks, email, Telegram and other channels with at-least-once semantics, retries, and a dead-letter queue. Official SDKs: TypeScript (\`npm install @kestrelmq/sdk\`) and Python (\`pip install kestrelmq\`). Self-host in 5 minutes with \`./scripts/selfhost-up.sh\`.

## Pricing

- Self-hosted: $0, MIT licensed, unlimited.
- Cloud Free: $0, 10k deliveries/month.
- Cloud Pro: $39/month (or $29/month billed yearly), 500k deliveries/month.

## Architecture

- API gateway: NestJS service exposing \`/v1\` REST endpoints and a \`/mcp\` Model Context Protocol endpoint.
- Storage: PostgreSQL is the source of truth for events, deliveries, and delivery attempts (transactional outbox). Events and deliveries record \`triggeredBy\` (\`api\` | \`dashboard\` | \`mcp\`).
- Queues & traffic shaping: Redis + BullMQ \`deliveries\` queue (concurrency 10, honoring per-integration \`maxConcurrency\` limits \`1..50\`), \`deliveries-dlq\` dead-letter queue, a \`maintenance\` queue, and an \`outbox-sweeper\` queue (60s repeatable job that re-enqueues PENDING deliveries stale for 30s). When waiting jobs exceed \`MAX_QUEUE_WAITING_JOBS\`, ingestion returns \`503 Service Unavailable\` with a \`Retry-After\` header (global queue backpressure).
- Workers: isolated BullMQ workers decrypt integration credentials (AES-256-GCM), render Handlebars templates, and call providers with a 10s timeout.
- Retries: exponential backoff 10s -> 1m -> 5m -> 30m -> 2h with ±10% jitter; 5 attempts by default; fatal 4xx fail immediately.
- Security: workspace-scoped SHA-256 API keys, HMAC-signed outbound webhooks (\`X-KestrelMQ-Timestamp\` + \`X-KestrelMQ-Signature: v1=<hex>\`, \`X-KestrelMQ-Delivery-Id\` / \`X-KestrelMQ-Event-Id\` for idempotency; \`POST /v1/workspaces/:id/rotate-secret\` keeps the previous secret for a grace window (\`gracePeriodHours\`, default 24 via \`SECRET_ROTATION_GRACE_HOURS\`, \`0\` = immediate) and emits \`v1=<new_hex>,v1=<old_hex>\` so receivers checking all \`v1=\` signatures rotate with zero downtime), DNS-pinned SSRF protection for outbound requests.

## Core APIs

- \`POST /v1/events\`: ingest an event (supports \`idempotencyKey\`, \`deliverAt\`; returns \`503\` + \`Retry-After\` if \`MAX_QUEUE_WAITING_JOBS\` is exceeded).
- \`GET /v1/deliveries\` and \`GET /v1/deliveries/:id\`: cursor-paginated deliveries and attempt timelines (includes \`triggeredBy\`: \`api\` | \`dashboard\` | \`mcp\`).
- \`POST /v1/deliveries/:id/replay\`: replay a FAILED delivery with a fresh retry budget (updates \`triggeredBy\`).
- \`POST /v1/deliveries/:id/cancel\`: cancel an uncompleted delivery.
- \`POST /v1/integrations\` and \`PATCH /v1/integrations/:id\`: create or update outbound integrations, including per-integration \`maxConcurrency\` (\`1..50\`) and \`isActive\` resume.
- \`PATCH /v1/workspaces/:id\` (\`alertWebhookUrl\`, \`dlqAlertsEnabled\`) and \`POST /v1/workspaces/:id/alerts/test\`: Workspace System Alerts.

## Official SDKs

Both SDKs are MIT licensed, send events (\`POST /v1/events\`) and verify outbound webhook signatures, including the \`v1=<new>,v1=<old>\` header sent during secret rotation. Both read \`KESTRELMQ_API_KEY\` and \`KESTRELMQ_BASE_URL\`.

- TypeScript: \`@kestrelmq/sdk\` 0.2.0 (${NPM_SDK_URL}, source ${TS_SDK_SOURCE_URL}). Install: \`npm install @kestrelmq/sdk\`. Zero dependencies, ESM, Node.js >= 22.12. \`new KestrelClient({ baseUrl, apiKey })\`, \`kestrel.events.send({ event, payload, idempotencyKey })\`, \`events.sendBulk\`, \`deliveries.list/get/replay/cancel\`, \`analytics.summary\`, \`verifyWebhookSignature({ payload, signatureHeader, secret, timestamp })\`. Docs: ${site}/docs/sdk/typescript-sdk
- Python: \`kestrelmq\` 0.1.0 (${PYPI_SDK_URL}, source ${PYTHON_SDK_SOURCE_URL}). Install: \`pip install kestrelmq\`. Python 3.10+, typed, built on \`httpx\` with a sync \`KestrelMQ\` and an async \`AsyncKestrelMQ\` client: \`KestrelMQ(api_key="kmq_live_...").send_event(event="order.paid", payload={...}, idempotency_key=...)\`. Webhooks: \`verify_webhook_signature(payload, signature_header, secrets, tolerance_seconds=300, *, timestamp=None)\` accepts a list of secrets. Errors: \`KestrelAPIError\`, \`KestrelTimeoutError\`. Docs: ${site}/docs/sdk/python-sdk
- Side-by-side TypeScript / Python / cURL quickstart: ${site}/docs/getting-started/quickstart

## Self-hosted setup (5 minutes)

- Requires Docker with Compose v2, \`openssl\`, \`curl\`, \`git\`.
- \`git clone https://github.com/dmereiauron/kestrelmq.git && cd kestrelmq && ./scripts/selfhost-up.sh\`
- The script generates \`.env.selfhost\` with random secrets and runs \`docker compose -f docker-compose.selfhost.yml --env-file .env.selfhost up -d --build\`: PostgreSQL, Redis, migrations, API (\`http://localhost:8080\`), worker and dashboard (\`http://localhost:3000\`).
- Guide: ${site}/docs/getting-started/docker-quickstart (HTTPS reverse proxy and variables: ${SELF_HOSTING_GUIDE_URL})

## Workspace System Alerts

- One alert destination per workspace (Settings → Alerts & Notifications in the dashboard): Slack incoming webhook, Discord webhook, Telegram \`sendMessage?chat_id=\` URL, or any URL (raw JSON signed with \`X-KestrelMQ-Signature\`).
- Alerts: \`dlq.threshold\` when a delivery is dead-lettered (at most one per event name every 5 minutes); quota alerts at 80% and 100% on KestrelMQ Cloud; \`alert.test\`.
- Docs: ${site}/docs/concepts/system-alerts

## Built-in Echo Sandbox & Signature Verifier

- \`/v1/sandbox/sink/:workspaceId\` (and optional \`/:mode\` or \`?simulate=\` supporting \`200\`, \`500\`, \`429\`, \`timeout\`) is a built-in webhook receiver: test delivery, retries, dead-letter routing and HMAC signatures without \`webhook.site\` or local tunnels (\`ngrok\`, \`cloudflared\`).
- Returns diagnostic JSON (\`receivedAt\`, \`method\`, \`headers\`, \`body\`, \`signatureValid\`) and stores the last 20 requests for 24 hours (\`GET /v1/sandbox/sink/:workspaceId/requests\`, workspace mode via \`GET\`/\`PATCH /v1/sandbox/sink/:workspaceId/config\`).
- Default backoff reaches the dead-letter queue after about 36 minutes; \`BACKOFF_SCALE_FACTOR=0.01\` on a test worker makes it under a minute.
- Interactive HMAC Signature Verifier: inside the dashboard **Delivery Inspector → Verify Signature** tab, KestrelMQ generates ready-to-run **Node.js**, **Python**, and **Go** verification snippets populated with that attempt's \`x-kestrelmq-signature\`, \`x-kestrelmq-timestamp\`, and raw body (handling comma-separated \`v1=<new>,v1=<old>\` rotation headers).
- Docs: ${site}/docs/concepts/testing-webhooks

## Key Endpoints & MCP

- API: https://api.kestrelmq.dev
- MCP: https://api.kestrelmq.dev/mcp (6 tools, 4 read-only resources)
- SDKs: \`@kestrelmq/sdk\` (${NPM_SDK_URL}), \`kestrelmq\` (${PYPI_SDK_URL})
- Full text of all docs and posts: ${site}/llms-full.txt

Endpoint \`POST /mcp\` (stateless Streamable HTTP, \`Authorization: Bearer kmq_live_...\`). Tools: \`send_event\`, \`list_deliveries\`, \`inspect_delivery\`, \`replay_delivery\`, \`get_analytics_summary\`, \`toggle_inbound_source\` (6 total, strict Zod schemas). Read-only resources: \`kestrelmq://schemas\`, \`kestrelmq://templates\`, and secret-redacted MCP Topology Resources \`kestrelmq://routing-rules\` (URL targets reduced to origin) and \`kestrelmq://integrations\` (\`channel\`, \`provider\`, \`isActive\`, \`maxConcurrency\`, \`pausedReason\` — credentials, signing secrets and full webhook URLs never included). Events and replays record \`triggeredBy\` (\`api\` | \`dashboard\` | \`mcp\`) for audit attribution.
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
- npm: ${NPM_SDK_URL}
- PyPI: ${PYPI_SDK_URL}
- Sitemap: ${site}/sitemap.xml
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
