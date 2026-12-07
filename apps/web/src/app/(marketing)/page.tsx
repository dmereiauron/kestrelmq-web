import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Download,
  FileJson2,
  GitBranch,
  History,
  Mail,
  Plus,
  Send,
  ShieldCheck,
  Split,
  Webhook,
  Zap,
} from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import { ChannelBadge, StatusBadge } from "@kestrelmq/ui/components/kestrel";
import { EcosystemSection } from "@/components/marketing/ecosystem-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { ComparisonSection } from "@/components/marketing/comparison-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { McpSection } from "@/components/marketing/mcp-section";
import { PricingSection } from "@/components/marketing/pricing-section";
import { siteConfig } from "@kestrelmq/ui/config/site";
import {
  NPM_SDK_URL,
  PUBLIC_SITE_URL,
  PYPI_SDK_URL,
  PYTHON_SDK_SOURCE_URL,
  TS_SDK_SOURCE_URL,
} from "@/lib/site-url";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const LANDING_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${PUBLIC_SITE_URL}/#software`,
      name: siteConfig.name,
      url: PUBLIC_SITE_URL,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Linux, macOS, Windows (Docker)",
      license: "https://opensource.org/licenses/MIT",
      description:
        "Open-source webhook and event delivery infrastructure with at-least-once delivery, HMAC-signed webhooks with interactive Node.js/Python/Go signature verification, a built-in Echo Sandbox (/v1/sandbox/sink/:workspaceId), a native MCP server with secret-redacted topology resources and triggeredBy audit attribution, per-integration concurrency limits, Workspace System Alerts, and official TypeScript and Python SDKs.",
      featureList: [
        "Built-in Echo Sandbox (/v1/sandbox/sink/:workspaceId) for 200, 500, 429, and timeout testing without external tunnels",
        "Interactive HMAC-SHA256 Signature Verifier in the Delivery Inspector (Node.js, Python, Go snippets)",
        "Native Streamable HTTP MCP Server (/mcp) with 6 tools, 4 read-only resources (kestrelmq://schemas, kestrelmq://templates, kestrelmq://routing-rules, kestrelmq://integrations), and triggeredBy audit attribution",
        "Per-integration concurrency limits (maxConcurrency 1..50) and 503 + Retry-After queue backpressure (MAX_QUEUE_WAITING_JOBS)",
        "Zero-downtime dual-secret HMAC rotation, AES-256-GCM credential vault, and DNS-pinned SSRF protection",
        "Official TypeScript (@kestrelmq/sdk) and Python (kestrelmq) SDKs and 5-minute Docker self-hosting",
      ],
      sameAs: [siteConfig.coreRepoUrl, NPM_SDK_URL, PYPI_SDK_URL],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": `${PUBLIC_SITE_URL}/#sdk-typescript`,
      name: "@kestrelmq/sdk",
      description:
        "Official zero-dependency TypeScript SDK for KestrelMQ. Install with npm install @kestrelmq/sdk.",
      programmingLanguage: "TypeScript",
      codeRepository: TS_SDK_SOURCE_URL,
      url: NPM_SDK_URL,
      license: "https://opensource.org/licenses/MIT",
      isPartOf: { "@id": `${PUBLIC_SITE_URL}/#software` },
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": `${PUBLIC_SITE_URL}/#sdk-python`,
      name: "kestrelmq",
      description:
        "Official Python SDK for KestrelMQ with sync KestrelMQ and async AsyncKestrelMQ clients and webhook signature verification. Install with pip install kestrelmq.",
      programmingLanguage: "Python",
      runtimePlatform: "Python 3.10+",
      codeRepository: PYTHON_SDK_SOURCE_URL,
      url: PYPI_SDK_URL,
      license: "https://opensource.org/licenses/MIT",
      isPartOf: { "@id": `${PUBLIC_SITE_URL}/#software` },
    },
    {
      "@type": "FAQPage",
      "@id": `${PUBLIC_SITE_URL}/#faq`,
      mainEntity: [
        {
          "@type": "Question",
          name: "Do failed retries count against my monthly quota?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. Only successfully completed deliveries count toward your monthly allowance (10,000 on Free, 500,000 on Pro). Retries, 429/5xx responses and deliveries that end in the dead-letter queue are never billed.",
          },
        },
        {
          "@type": "Question",
          name: "What does at-least-once delivery mean, and how does Idempotency-Key fit in?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Every accepted event (202 Accepted) is delivered at least once, so a timeout or 5xx after the payload was sent can cause a retry and a duplicate. Send an Idempotency-Key on ingest so a repeated key within 24 hours returns the original event, and on the receiving side verify X-KestrelMQ-Signature and deduplicate on X-KestrelMQ-Delivery-Id.",
          },
        },
        {
          "@type": "Question",
          name: "Can I move from Cloud to Self-Hosted later (or the other way)?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Cloud and Self-Hosted run the same REST endpoints, JSON Schema contracts, Handlebars templates and signature format, so switching is a base URL and API key change. Self-hosting is MIT licensed with no quotas or license fees via ./scripts/selfhost-up.sh.",
          },
        },
        {
          "@type": "Question",
          name: "Which languages have official SDKs?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "TypeScript (npm install @kestrelmq/sdk) and Python (pip install kestrelmq, Python 3.10+, sync and async clients). Both send events and verify webhook signatures, including during secret rotation, and the Delivery Inspector generates ready-to-run Node.js, Python, and Go HMAC verification snippets for any attempt.",
          },
        },
        {
          "@type": "Question",
          name: "How can I test retries, DLQ and HMAC signatures without ngrok or webhook.site?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Use KestrelMQ's built-in Echo Sandbox at /v1/sandbox/sink/:workspaceId (with /200, /500, /429, or /timeout modes). It records incoming requests inside your workspace, returns diagnostic JSON (receivedAt, method, headers, body, signatureValid), and lets you verify retries and deliveries-dlq with zero external tunnels.",
          },
        },
        {
          "@type": "Question",
          name: "How do Claude Code and Cursor inspect my routing topology via MCP without exposing secrets?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Point your editor at /mcp with a workspace kmq_live_ API key. Alongside 6 strict Zod-validated tools, KestrelMQ exposes 4 read-only resources: kestrelmq://schemas, kestrelmq://templates, kestrelmq://routing-rules (URLs reduced to their origin), and kestrelmq://integrations (channel, provider, maxConcurrency, and pause state — credentials and signing secrets are never included). Every event and replay also records triggeredBy (api, dashboard, or mcp).",
          },
        },
        {
          "@type": "Question",
          name: "How do billing, cancellation and refunds work?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Pro is $39 / month, or $29 / month billed yearly, processed via Polar. Cancel any time and keep Pro until the end of the paid period, with a 14-day full refund policy for new Pro subscriptions.",
          },
        },
        {
          "@type": "Question",
          name: "What happens if I go over my plan?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Free workspaces are capped at 10,000 deliveries / month. Pro includes 500,000 and adds $8 per extra 100k. Requests above your rate limit (60 or 3,000 per minute) receive 429 with a Retry-After header.",
          },
        },
      ],
    },
  ],
};

const PIPELINE_STEPS = [
  {
    step: "1",
    title: "Ingest (<10ms)",
    icon: Zap,
    body: "Checks the SHA-256 API key, runs Ajv validation, locks Idempotency-Key for 24h, commits the event and PENDING rows in one PostgreSQL transaction, and returns 202 Accepted.",
    tags: [
      { label: "202 Accepted", dot: "bg-dot-ok" },
      { label: "Idempotency-Key" },
    ],
  },
  {
    step: "2",
    title: "Route & Render",
    icon: GitBranch,
    body: "Dot-prefix wildcards (order.*) and JsonLogic predicates fan one event out across matched integrations. Workers render sandboxed Handlebars templates or pass pre-rendered payload fields.",
    tags: [{ label: "order.*" }, { label: "JsonLogic · Handlebars" }],
  },
  {
    step: "3",
    title: "Sign & Deliver",
    icon: Send,
    body: "A BullMQ worker decrypts AES-256-GCM credentials in memory, signs \"{timestamp}.{rawBody}\" with HMAC-SHA256 (v1=), pins the resolved IP against DNS rebinding, and dispatches with a 10s timeout.",
    tags: [{ label: "X-KestrelMQ-Signature" }, { label: "10s timeout" }],
  },
  {
    step: "4",
    title: "Audit & DLQ",
    icon: History,
    body: "Transient 429/5xx failures back off across 10s → 1m → 5m → 30m → 2h (±10% jitter) before landing in deliveries-dlq. Every attempt logs masked payloads, triggeredBy attribution, and verifier snippets.",
    tags: [
      { label: "Verify Signature" },
      { label: "DLQ Replay", dot: "bg-dot-err" },
    ],
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(LANDING_JSON_LD).replace(/</g, "\\u003c"),
        }}
      />

      {/* 1. Hero Section */}
      <HeroSection />

      {/* 1b. Official SDKs & Self-Hosted Strip */}
      <EcosystemSection />

      {/* 2. Architecture Bento Grid */}
      <section
        id="architecture"
        className="scroll-mt-16 border-b border-border bg-bg-base py-14 md:py-20 lg:py-22"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-10 lg:px-12">
          <div className="flex max-w-[740px] flex-col gap-3.5">
            <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
              CORE ARCHITECTURE
            </span>
            <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
              How the gateway, outbox, and workers split the work.
            </h2>
            <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
              Ingestion never waits on an external HTTP call. PostgreSQL holds
              the state, Redis and BullMQ drive retries, and outbound sockets
              validate every resolved IP before connecting.
            </p>
          </div>

          {/* Bento Rows */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
            {/* Card 1 (Wide 7 cols): Isolated BullMQ Workers */}
            <div className="flex flex-col justify-between gap-5 rounded-[10px] border border-border bg-bg-card p-5 sm:p-7 lg:col-span-7">
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex size-[34px] shrink-0 items-center justify-center rounded-[8px] border border-border bg-bg-elevated text-text-secondary">
                    <Split className="size-4" />
                  </div>
                  <h3 className="font-sans text-[16px] font-semibold text-text-primary sm:text-[18px]">
                    Isolated BullMQ Workers
                  </h3>
                </div>
                <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary sm:text-[14px]">
                  The HTTP gateway writes to PostgreSQL, pushes to BullMQ, and
                  returns in under 10ms without opening an outbound socket. If
                  waiting jobs cross{" "}
                  <code className="font-mono text-xs text-text-primary">
                    MAX_QUEUE_WAITING_JOBS
                  </code>
                  , ingestion sheds load with{" "}
                  <code className="font-mono text-xs text-text-primary">
                    503 + Retry-After
                  </code>{" "}
                  instead of exhausting Redis memory. Separate worker processes
                  enforce per-integration{" "}
                  <code className="font-mono text-xs text-text-primary">
                    maxConcurrency
                  </code>{" "}
                  caps (<code className="font-mono text-xs text-text-primary">1..50</code>), retry transient 429/5xx with ±10% jitter, and move
                  exhausted jobs to{" "}
                  <code className="font-mono text-xs text-text-primary">
                    deliveries-dlq
                  </code>
                  .
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="flex flex-col gap-1 rounded-[8px] border border-border bg-bg-elevated px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-dot-ok"
                      />
                      <span className="truncate font-mono text-[11.5px] text-text-primary">
                        node dist/main.js
                      </span>
                    </div>
                    <span className="font-sans text-[11px] text-text-muted">
                      API gateway · stateless
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 rounded-[8px] border border-border bg-bg-elevated px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-accent-primary"
                      />
                      <span className="truncate font-mono text-[11.5px] text-text-primary">
                        Redis · BullMQ
                      </span>
                    </div>
                    <span className="font-sans text-[11px] text-text-muted">
                      deliveries + deliveries-dlq
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 rounded-[8px] border border-border bg-bg-elevated px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-dot-ok"
                      />
                      <span className="truncate font-mono text-[11.5px] text-text-primary">
                        node dist/worker.js
                      </span>
                    </div>
                    <span className="font-sans text-[11px] text-text-muted">
                      workers · concurrency 10
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-mono text-[11px] text-text-muted">
                    Jittered backoff:
                  </span>
                  {["10s", "1m", "5m", "30m", "2h"].map((step) => (
                    <span
                      key={step}
                      className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10.5px] text-text-secondary"
                    >
                      {step}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Card 2 (5 cols): Schema Validation STRICT / WARN */}
            <div className="flex flex-col justify-between gap-5 rounded-[10px] border border-border bg-bg-card p-5 sm:p-7 lg:col-span-5">
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex size-[34px] shrink-0 items-center justify-center rounded-[8px] border border-border bg-bg-elevated text-text-secondary">
                    <FileJson2 className="size-4" />
                  </div>
                  <h3 className="font-sans text-[16px] font-semibold text-text-primary sm:text-[18px]">
                    Schema Validation{" "}
                    <span className="font-mono text-[14px] text-accent-primary">
                      STRICT / WARN
                    </span>
                  </h3>
                </div>
                <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary sm:text-[14px]">
                  Attach Draft-07 JSON Schemas to event names and compile them
                  once with Ajv. Turn on{" "}
                  <code className="font-mono text-xs text-text-primary">
                    WARN
                  </code>{" "}
                  during migrations to record payload drift without dropping
                  traffic, then flip to{" "}
                  <code className="font-mono text-xs text-text-primary">
                    STRICT
                  </code>{" "}
                  to reject malformed payloads at ingress with RFC 9457{" "}
                  <code className="font-mono text-xs text-text-primary">
                    application/problem+json
                  </code>
                  .
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status="STRICT" size="sm" />
                  <StatusBadge status="WARN" size="sm" />
                  <StatusBadge status="DISABLED" size="sm" />
                </div>
                <div className="rounded-[7px] border border-border bg-bg-elevated px-3 py-2 font-mono text-[11px] text-text-secondary">
                  <span className="text-state-error">400</span>{" "}
                  <span className="text-text-muted">·</span>{" "}
                  <span>errors.kestrelmq.dev/bad-request</span>
                </div>
              </div>
            </div>

            {/* Card 3 (5 cols): HMAC Ingress Buffering */}
            <div className="flex flex-col justify-between gap-5 rounded-[10px] border border-border bg-bg-card p-5 sm:p-7 lg:col-span-5">
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex size-[34px] shrink-0 items-center justify-center rounded-[8px] border border-border bg-bg-elevated text-text-secondary">
                    <Download className="size-4" />
                  </div>
                  <h3 className="font-sans text-[16px] font-semibold text-text-primary sm:text-[18px]">
                    HMAC Ingress Buffering
                  </h3>
                </div>
                <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary sm:text-[14px]">
                  Check Stripe, Shopify, GitHub, or custom HMAC signatures over
                  raw request bytes before JSON parsing. Pause an inbound source
                  during database deploys — KestrelMQ keeps returning{" "}
                  <code className="font-mono text-xs text-text-primary">
                    200 OK
                  </code>{" "}
                  upstream, holds deliveries as{" "}
                  <code className="font-mono text-xs text-text-primary">
                    PAUSED
                  </code>
                  , and drains them at{" "}
                  <code className="font-mono text-xs text-text-primary">
                    max_rate_per_sec
                  </code>{" "}
                  on resume.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status="PAUSED" bufferingCount={42} size="sm" />
                <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[11px] text-text-secondary">
                  max_rate_per_sec: 10
                </span>
              </div>
            </div>

            {/* Card 4 (Wide 7 cols): AES-256-GCM Vault */}
            <div className="flex flex-col justify-between gap-5 rounded-[10px] border border-border bg-bg-card p-5 sm:p-7 lg:col-span-7">
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex size-[34px] shrink-0 items-center justify-center rounded-[8px] border border-border bg-bg-elevated text-text-secondary">
                    <ShieldCheck className="size-4" />
                  </div>
                  <h3 className="font-sans text-[16px] font-semibold text-text-primary sm:text-[18px]">
                    AES-256-GCM Credential Vault
                  </h3>
                </div>
                <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary sm:text-[14px]">
                  Provider tokens, Mailgun keys, and signing secrets are
                  encrypted before hitting PostgreSQL using{" "}
                  <code className="font-mono text-xs text-text-primary">
                    AES-256-GCM
                  </code>{" "}
                  with a random 12-byte IV and 16-byte auth tag per record.
                  Workspace API keys store only{" "}
                  <code className="font-mono text-xs text-text-primary">
                    SHA-256
                  </code>{" "}
                  digests, passwords use{" "}
                  <code className="font-mono text-xs text-text-primary">
                    Argon2id
                  </code>
                  , and sensitive keys are scrubbed before attempt logs touch
                  disk.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-dot-ok"
                  />
                  AES-256-GCM
                </span>
                <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
                  SHA-256 API Keys
                </span>
                <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
                  Argon2id
                </span>
                <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
                  HMAC-SHA256
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-state-error-border bg-state-error-bg px-2.5 py-1 font-mono text-[10.5px] text-state-error">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-dot-err"
                  />
                  &quot;[REDACTED]&quot;
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 4-Step Delivery Pipeline */}
      <section
        id="pipeline"
        className="scroll-mt-16 border-b border-border bg-bg-card py-14 md:py-20 lg:py-22"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-10 lg:px-12">
          <div className="flex max-w-[740px] flex-col gap-3.5">
            <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
              PIPELINE WALKTHROUGH
            </span>
            <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
              What happens after POST /v1/events.
            </h2>
            <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
              One transactional write on the way in, asynchronous fan-out on the
              way out, and an outbox sweeper every 60 seconds that re-enqueues
              any PENDING row older than 30 seconds if Redis loses state.
            </p>
          </div>

          {/* 4 Stages with Responsive Connectors */}
          <div className="flex flex-col items-stretch lg:flex-row">
            {PIPELINE_STEPS.map((stage, index) => {
              const Icon = stage.icon;
              const isLast = index === PIPELINE_STEPS.length - 1;

              return (
                <div
                  key={stage.step}
                  className="flex flex-1 flex-col items-stretch lg:flex-row"
                >
                  <div className="flex flex-1 flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-base p-5 sm:p-6">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated font-mono text-xs font-semibold text-accent-primary">
                          {stage.step}
                        </span>
                        <h3 className="flex-1 font-sans text-[15px] font-semibold text-text-primary">
                          {stage.title}
                        </h3>
                        <Icon className="size-4 shrink-0 text-text-muted" />
                      </div>
                      <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
                        {stage.body}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {stage.tags.map((tag) => (
                        <span
                          key={tag.label}
                          className="inline-flex items-center gap-1.5 rounded-[5px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10px] text-text-secondary"
                        >
                          {"dot" in tag && tag.dot && (
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${tag.dot}`}
                            />
                          )}
                          {tag.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  {!isLast && (
                    <>
                      {/* Desktop Horizontal Connector */}
                      <div
                        aria-hidden="true"
                        className="hidden w-10 shrink-0 items-center justify-center lg:flex"
                      >
                        <span className="h-px w-3 bg-border" />
                        <ChevronRight className="size-4 shrink-0 text-text-muted" />
                      </div>
                      {/* Mobile Vertical Connector */}
                      <div
                        aria-hidden="true"
                        className="flex h-7 items-center justify-center lg:hidden"
                      >
                        <ChevronDown className="size-4 text-text-muted" />
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Native MCP Server Section */}
      <McpSection />

      {/* 5. Extensible Connector Registry */}
      <section
        id="connectors"
        className="scroll-mt-16 border-b border-border bg-bg-card py-14 md:py-20 lg:py-22"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-9 lg:px-12">
          {/* Heading + Registry Pill */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="flex max-w-[760px] flex-col gap-3.5">
              <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
                OUTBOUND &amp; INBOUND DRIVERS
              </span>
              <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
                Webhooks, email, Telegram, and inbound gateways in one worker
                pool.
              </h2>
              <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
                Every delivery channel implements the same{" "}
                <code className="font-mono text-[13px] text-text-primary">
                  NotificationProvider
                </code>{" "}
                interface, so Mailgun emails and Telegram alerts share the same
                retry curve, concurrency caps, and dead-letter replay as HTTP
                webhooks.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-[6px] border border-border bg-bg-elevated px-3 py-2">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              <span className="font-mono text-[11px] text-text-secondary">
                NotificationProvider interface • Built-in drivers
              </span>
            </div>
          </div>

          {/* 4 Active Provider Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {/* 1. Webhook HTTP */}
            <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-base p-5">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
                      <Webhook className="size-4" />
                    </div>
                    <h3 className="font-sans text-[15px] font-semibold text-text-primary">
                      Webhook HTTP
                    </h3>
                  </div>
                  <ChannelBadge channel="WEBHOOK" showMeta={false} size="sm" />
                </div>
                <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
                  Any HTTPS endpoint with HMAC-SHA256 timestamped signatures,
                  custom headers, and per-rule{" "}
                  <code className="font-mono text-xs text-text-primary">
                    targetOverride
                  </code>
                  .
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    X-KestrelMQ-Signature
                  </span>
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    targetOverride
                  </span>
                </div>
                <div className="flex items-center gap-2 border-t border-border pt-3">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-dot-ok"
                  />
                  <span className="font-mono text-[10.5px] text-text-muted">
                    Active · Outbound HTTP
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Email Mailgun */}
            <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-base p-5">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
                      <Mail className="size-4" />
                    </div>
                    <h3 className="font-sans text-[15px] font-semibold text-text-primary">
                      Email Mailgun
                    </h3>
                  </div>
                  <ChannelBadge channel="EMAIL" showMeta={false} size="sm" />
                </div>
                <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
                  Transactional email delivery through Mailgun REST API with
                  Handlebars subject/body templates or raw{" "}
                  <code className="font-mono text-xs text-text-primary">
                    payload.html
                  </code>
                  .
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    Mailgun REST
                  </span>
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    BYOT HTML
                  </span>
                </div>
                <div className="flex items-center gap-2 border-t border-border pt-3">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-dot-ok"
                  />
                  <span className="font-mono text-[10.5px] text-text-muted">
                    Active · Mailgun driver
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Telegram Bot API */}
            <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-base p-5">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-agent">
                      <Send className="size-4" />
                    </div>
                    <h3 className="font-sans text-[15px] font-semibold text-text-primary">
                      Telegram Bot API
                    </h3>
                  </div>
                  <ChannelBadge channel="TELEGRAM" showMeta={false} size="sm" />
                </div>
                <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
                  Real-time operational notifications and chat alerts via
                  Telegram Bot API sharing the same retry budget and DLQ.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    Bot API
                  </span>
                  <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10px] text-text-secondary">
                    chat_id routing
                  </span>
                </div>
                <div className="flex items-center gap-2 border-t border-border pt-3">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-dot-ok"
                  />
                  <span className="font-mono text-[10.5px] text-text-muted">
                    Active · Telegram driver
                  </span>
                </div>
              </div>
            </div>

            {/* 4. Stripe / Shopify / GitHub Inbound */}
            <div className="flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-base p-5">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-text-secondary">
                    <Download className="size-4" />
                  </div>
                  <h3 className="font-sans text-[15px] font-semibold text-text-primary">
                    Stripe / Shopify / GitHub Inbound
                  </h3>
                </div>
                <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
                  Signed inbound webhook gateways verified over the raw request
                  body with pause/resume buffering and rate-controlled drain.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-1.5">
                  <ChannelBadge channel="STRIPE" showMeta={false} size="sm" />
                  <ChannelBadge channel="SHOPIFY" showMeta={false} size="sm" />
                  <ChannelBadge channel="GITHUB" showMeta={false} size="sm" />
                </div>
                <div className="flex items-center gap-2 border-t border-border pt-3">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-dot-ok"
                  />
                  <span className="font-mono text-[10.5px] text-text-muted">
                    Active · Preset &amp; Custom HMAC
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Expansion Card: + Custom Adapter */}
          <div className="grid grid-cols-1 gap-4 rounded-[10px] border border-dashed border-border bg-bg-base/50 p-5 sm:p-6 lg:grid-cols-12 lg:items-center lg:gap-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start lg:col-span-7">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-[8px] border border-border bg-bg-elevated text-accent-primary">
                <Plus className="size-[18px]" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-sans text-[15px] font-semibold text-text-primary sm:text-[16px]">
                  + Custom Adapter
                </h3>
                <p className="font-sans text-[13.5px] leading-[1.6] text-text-secondary">
                  Implement the{" "}
                  <code className="font-mono text-xs text-text-primary">
                    NotificationProvider
                  </code>{" "}
                  interface, register it with{" "}
                  <code className="font-mono text-xs text-text-primary">
                    ProviderFactory
                  </code>
                  , and your driver automatically inherits retries, jittered
                  backoff, DLQ, templating, and masked audit logs.
                </p>
                <div className="pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    nativeButton={false}
                    render={<Link href="/docs" />}
                    className="h-8 gap-1.5 rounded-[6px] border-border bg-bg-elevated px-3 font-sans text-xs font-semibold text-text-primary hover:bg-bg-hover"
                  >
                    <span>Adapter guide</span>
                    <ArrowUpRight className="size-3.5 text-text-muted" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-[8px] border border-border bg-bg-base p-4 lg:col-span-5">
              <pre className="font-mono text-[11.5px] leading-[1.65] text-text-secondary">
                <code>
                  <span className="text-text-muted">interface</span>{" "}
                  <span className="text-accent-primary">
                    NotificationProvider
                  </span>{" "}
                  <span className="text-text-muted">{"{"}</span>
                  {"\n  "}
                  <span className="text-text-primary">send</span>
                  <span className="text-text-secondary">
                    (ctx: DeliveryContext)
                  </span>
                  <span className="text-text-muted">:</span>
                  {"\n    "}
                  <span className="text-text-secondary">Promise&lt;</span>
                  <span className="text-accent-primary">ProviderResult</span>
                  <span className="text-text-secondary">&gt;</span>
                  <span className="text-text-muted">;</span>
                  {"\n"}
                  <span className="text-text-muted">{"}"}</span>
                </code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Comparison */}
      <ComparisonSection />

      {/* 7. Pricing */}
      <PricingSection />

      {/* 8. FAQ */}
      <FaqSection />
    </div>
  );
}
