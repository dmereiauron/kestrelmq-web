import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  Code2,
  GitBranch,
  Layers,
  LockOpen,
  Package,
  Scale,
  Server,
} from "lucide-react";

import { Button } from "@kestrelmq/ui/components/ui/button";
import { ChannelBadge, StatusBadge } from "@kestrelmq/ui/components/kestrel";
import { siteConfig } from "@kestrelmq/ui/config/site";
import {
  RelatedTrustPages,
  TrustNavStrip,
} from "@/components/marketing/trust-nav";
import { NPM_SDK_URL, PUBLIC_SITE_URL, PYPI_SDK_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "About KestrelMQ — Open-Core Event & Webhook Infrastructure",
  description:
    "Learn about KestrelMQ's Open Core philosophy, permissive MIT license, zero vendor lock-in design, guaranteed event-routing pipeline, and native MCP server.",
  alternates: {
    canonical: `${PUBLIC_SITE_URL}/about`,
  },
};

const ABOUT_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${PUBLIC_SITE_URL}/#organization`,
      name: siteConfig.name,
      url: PUBLIC_SITE_URL,
      description:
        "Open-core notification orchestration and guaranteed webhook, email, Telegram, and MCP event delivery platform with a built-in Echo Sandbox, interactive HMAC signature verifier, secret-redacted MCP topology resources, and per-integration concurrency controls.",
      sameAs: [siteConfig.coreRepoUrl, NPM_SDK_URL, PYPI_SDK_URL],
      contactPoint: [
        {
          "@type": "ContactPoint",
          contactType: "security",
          email: "security@kestrelmq.dev",
          url: `${PUBLIC_SITE_URL}/security`,
        },
        {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: "support@kestrelmq.dev",
          url: `${PUBLIC_SITE_URL}/terms#refunds`,
        },
      ],
    },
    {
      "@type": "AboutPage",
      "@id": `${PUBLIC_SITE_URL}/about#webpage`,
      url: `${PUBLIC_SITE_URL}/about`,
      name: "About KestrelMQ — Open-Core Event & Webhook Infrastructure",
      description:
        "Project overview covering KestrelMQ's Open Core philosophy, MIT license, zero vendor lock-in architecture, core event-routing engine, and native Model Context Protocol (MCP) server.",
      inLanguage: "en",
      isPartOf: {
        "@type": "WebSite",
        "@id": `${PUBLIC_SITE_URL}/#website`,
        name: siteConfig.name,
        url: PUBLIC_SITE_URL,
      },
      mainEntity: {
        "@id": `${PUBLIC_SITE_URL}/#organization`,
      },
      about: {
        "@type": "SoftwareApplication",
        name: siteConfig.name,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Linux, macOS, Docker, Kubernetes",
        license: "https://opensource.org/licenses/MIT",
        codeRepository: siteConfig.coreRepoUrl,
        downloadUrl: NPM_SDK_URL,
      },
    },
  ],
};

const PHILOSOPHY_PILLARS = [
  {
    icon: Scale,
    eyebrow: "MIT LICENSED CORE",
    title: "Permissive Open Core, never crippled",
    body: "The KestrelMQ event gateway, BullMQ delivery workers, AES-256-GCM vault, inbound HMAC gateway, @kestrelmq/sdk TypeScript and kestrelmq Python clients, and MCP server are released under the MIT License. Security primitives, schema validation, and dead-letter recovery belong in the open foundation — never behind an enterprise paywall.",
  },
  {
    icon: LockOpen,
    eyebrow: "PORTABILITY",
    title: "Zero vendor lock-in by contract",
    body: "Managed Cloud and Self-Hosted deployments run the exact same REST endpoints (/v1/*), JSON Schema contracts, Handlebars templates, and X-KestrelMQ-Signature wire format backed by standard PostgreSQL and Redis. Switching between Cloud and your own cluster is a single baseUrl environment variable change.",
  },
] as const;

const ARCHITECTURE_LAYERS = [
  {
    step: "01",
    title: "Stateless HTTP Gateway (<10ms p99)",
    icon: Layers,
    detail:
      "Authenticates workspace SHA-256 API keys, enforces Redis sliding-window quotas, acquires 24-hour Idempotency-Key locks, validates payloads against compiled Ajv JSON Schemas (STRICT, WARN, or DISABLED), commits the event and matched deliveries in one PostgreSQL transaction, and returns 202 Accepted with zero synchronous outbound I/O.",
    badges: ["POST /v1/events", "Ajv JSON Schema", "202 Accepted"],
  },
  {
    step: "02",
    title: "Declarative Fan-Out & Inbound Buffering",
    icon: GitBranch,
    detail:
      "Wildcard event patterns (e.g. order.*) and JsonLogic filter predicates fan one domain event out across Webhook HTTP, Mailgun Email, and Telegram Bot adapters simultaneously. On the ingress side, signed Stripe, Shopify, GitHub, and custom HMAC gateways verify raw bytes and support pause/resume maintenance buffering at max_rate_per_sec.",
    badges: ["JsonLogic Rules", "Handlebars / BYOT", "HMAC Ingress"],
  },
  {
    step: "03",
    title: "Isolated BullMQ Workers & DLQ Recovery",
    icon: Server,
    detail:
      "Horizontally scalable worker processes consume from the deliveries queue, unseal AES-256-GCM credentials strictly in memory, sign outbound webhooks with HMAC-SHA256, enforce DNS-pinned SSRF guards and 10s timeouts, retry transient 429/5xx failures with jittered backoff, and route exhausted jobs to deliveries-dlq for one-click or SDK replay.",
    badges: ["BullMQ Workers", "Jittered Backoff", "deliveries-dlq"],
  },
  {
    step: "04",
    title: "Native Streamable HTTP MCP Server",
    icon: Bot,
    detail:
      "Mounted natively at /mcp behind the same workspace API key guard and rate limiter, KestrelMQ exposes 6 strict Zod-validated tools (send_event, list_deliveries, inspect_delivery, replay_delivery, get_analytics_summary, toggle_inbound_source) and 4 read-only resources (kestrelmq://schemas, kestrelmq://templates, kestrelmq://routing-rules, kestrelmq://integrations) to Claude Code, Cursor, and SRE agents.",
    badges: ["POST /mcp", "6 Agent Tools", "kestrelmq://schemas"],
  },
] as const;

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pt-10 pb-16 sm:px-8 md:pt-14 md:pb-20 lg:px-12 lg:pt-16 lg:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ABOUT_JSON_LD).replace(/</g, "\\u003c"),
        }}
      />

      <article className="mx-auto flex w-full max-w-[860px] flex-col gap-8">
        <TrustNavStrip current="about" />

        {/* Page Header */}
        <header className="flex flex-col gap-3.5">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            ABOUT KESTRELMQ
          </span>
          <h1 className="font-sans text-[30px] leading-[1.15] font-bold tracking-[-0.03em] text-text-primary sm:text-[40px]">
            Open-core event routing built like durable infrastructure.
          </h1>
          <p className="font-sans text-[14.5px] leading-[1.65] text-text-secondary sm:text-[16px]">
            KestrelMQ is a multi-tenant notification orchestration and
            guaranteed webhook delivery control plane. Emit one structured
            domain event from your application — KestrelMQ handles schema
            contracts, fan-out routing, cryptographic signing, exponential
            retries, dead-letter recovery, and AI agent observability.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              MIT License
            </span>
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              Open Core · Zero Telemetry
            </span>
            <span className="inline-flex items-center rounded-[6px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary">
              PostgreSQL · Redis · BullMQ
            </span>
            <ChannelBadge channel="MCP" size="sm" />
          </div>
        </header>

        {/* Open Source & Ecosystem Links */}
        <section
          aria-label="Open-source repositories and packages"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <a
            href={siteConfig.coreRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-card p-5 transition-colors hover:border-ring hover:bg-bg-hover outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
          >
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
                    <Code2 className="size-4" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-text-primary">
                    dmereiauron/kestrelmq
                  </span>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-primary" />
              </div>
              <p className="font-sans text-[13.5px] leading-[1.6] text-text-secondary">
                Core NestJS gateway, isolated BullMQ workers, AES-256-GCM
                credential vault, inbound webhook gateways, Docker Compose
                stack, and MCP server source code.
              </p>
            </div>
            <div className="flex items-center gap-2 border-t border-border pt-3">
              <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10.5px] text-text-secondary">
                GitHub Repository
              </span>
              <span className="font-mono text-[10.5px] text-text-muted">
                MIT License
              </span>
            </div>
          </a>

          <a
            href={NPM_SDK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-card p-5 transition-colors hover:border-ring hover:bg-bg-hover outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
          >
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-agent">
                    <Package className="size-4" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-text-primary">
                    @kestrelmq/sdk
                  </span>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-agent" />
              </div>
              <p className="font-sans text-[13.5px] leading-[1.6] text-text-secondary">
                Zero-dependency, strictly typed ESM TypeScript SDK built on
                native{" "}
                <code className="rounded-[4px] border border-border bg-bg-elevated px-1 py-0.5 font-mono text-[11.5px] text-text-primary">
                  fetch
                </code>{" "}
                for single &amp; streaming CSV ingestion, delivery inspection,
                replay, and RFC 9457 error handling.
              </p>
            </div>
            <div className="flex items-center gap-2 border-t border-border pt-3">
              <span className="rounded-[5px] border border-accent-agent-border bg-accent-agent-bg px-2 py-0.5 font-mono text-[10.5px] text-accent-agent">
                npm Registry
              </span>
              <span className="font-mono text-[10.5px] text-text-muted">
                Zero runtime dependencies
              </span>
            </div>
          </a>

          <a
            href={PYPI_SDK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between gap-4 rounded-[10px] border border-border bg-bg-card p-5 transition-colors hover:border-ring hover:bg-bg-hover outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6"
          >
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-agent">
                    <Package className="size-4" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-text-primary">
                    kestrelmq
                  </span>
                </div>
                <ArrowUpRight className="size-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-agent" />
              </div>
              <p className="font-sans text-[13.5px] leading-[1.6] text-text-secondary">
                Typed Python 3.10+ SDK with sync{" "}
                <code className="rounded-[4px] border border-border bg-bg-elevated px-1 py-0.5 font-mono text-[11.5px] text-text-primary">
                  KestrelMQ
                </code>{" "}
                and async{" "}
                <code className="rounded-[4px] border border-border bg-bg-elevated px-1 py-0.5 font-mono text-[11.5px] text-text-primary">
                  AsyncKestrelMQ
                </code>{" "}
                clients and webhook signature verification with secret
                rotation.
              </p>
            </div>
            <div className="flex items-center gap-2 border-t border-border pt-3">
              <span className="rounded-[5px] border border-accent-agent-border bg-accent-agent-bg px-2 py-0.5 font-mono text-[10.5px] text-accent-agent">
                PyPI
              </span>
              <span className="font-mono text-[10.5px] text-text-muted">
                pip install kestrelmq
              </span>
            </div>
          </a>
        </section>

        <div className="h-px w-full bg-border" />

        {/* Why KestrelMQ Exists */}
        <section className="flex flex-col gap-3">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
            Why we built KestrelMQ
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Engineering teams repeatedly rebuild the same fragile notification
            plumbing inside product monoliths: synchronous HTTP calls that spike
            tail latency, ad-hoc retry loops without jitter, unencrypted API
            tokens scattered across environment variables, and zero visibility
            when a customer&apos;s webhook endpoint goes down during a deploy.
            Existing SaaS alternatives solve delivery only by locking routing
            logic, templates, and audit logs inside proprietary clouds priced by
            seat or retry volume.
          </p>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            KestrelMQ treats event delivery as auditable, portable systems
            infrastructure. Whether you run a single Docker Compose stack on
            your own VPC or use Managed Cloud for zero-maintenance operations,
            every event follows deterministic schema contracts, cryptographic
            signing, and full attempt-level traceability.
          </p>
        </section>

        {/* Open Core & Zero Lock-In Cards */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PHILOSOPHY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex flex-col gap-3 rounded-[10px] border border-border bg-bg-card p-5 sm:p-6"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated text-accent-primary">
                    <Icon className="size-4" />
                  </div>
                  <span className="font-mono text-[10.5px] tracking-[0.08em] text-accent-primary uppercase">
                    {pillar.eyebrow}
                  </span>
                </div>
                <h3 className="font-sans text-[16px] font-semibold text-text-primary">
                  {pillar.title}
                </h3>
                <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary">
                  {pillar.body}
                </p>
              </div>
            );
          })}
        </section>

        {/* Core Event-Routing & MCP Architecture */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase">
              SYSTEM DESIGN
            </span>
            <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
              Core event-routing &amp; MCP architecture
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              KestrelMQ separates high-throughput HTTP ingestion from outbound
              provider execution and exposes the entire workspace control plane
              to both human operators and Model Context Protocol (MCP) agents.
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            {ARCHITECTURE_LAYERS.map((layer) => {
              const Icon = layer.icon;
              return (
                <div
                  key={layer.step}
                  className="flex flex-col gap-3.5 rounded-[10px] border border-border bg-bg-card p-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] border border-border bg-bg-elevated font-mono text-xs font-semibold text-accent-primary">
                        {layer.step}
                      </span>
                      <h3 className="font-sans text-[15.5px] font-semibold text-text-primary">
                        {layer.title}
                      </h3>
                    </div>
                    <Icon className="size-4 shrink-0 text-text-muted" />
                  </div>

                  <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary sm:text-[14px]">
                    {layer.detail}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {layer.badges.map((badge) => (
                      <span
                        key={badge}
                        className="rounded-[5px] border border-border bg-bg-elevated px-2.5 py-1 font-mono text-[10.5px] text-text-secondary"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cloud vs Self-Hosted Parity Summary */}
        <section className="flex flex-col gap-4 rounded-[10px] border border-border bg-bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-[17px] font-semibold text-text-primary sm:text-[19px]">
              One engine, two deployment modes
            </h2>
            <div className="flex items-center gap-2">
              <StatusBadge status="ACTIVE" label="SELF-HOSTED MIT" size="sm" />
              <StatusBadge status="PRO" label="MANAGED CLOUD" size="sm" />
            </div>
          </div>
          <p className="font-sans text-[13.5px] leading-[1.65] text-text-secondary sm:text-[14px]">
            Self-hosted instances contain zero phone-home telemetry and give you
            complete custody of your PostgreSQL, Redis, and{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              ENCRYPTION_MASTER_KEY
            </code>{" "}
            secrets. Managed Cloud runs the identical container images with
            automated backups, managed TLS, sliding-window rate protection, and
            zero-config onboarding — where failed delivery retries never count
            against your monthly quota.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              nativeButton={false}
              render={<Link href="/docs" />}
              className="h-9 gap-1.5 rounded-[7px] bg-accent-primary px-4 font-sans text-[13px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
            >
              <span>Read the Documentation</span>
              <ArrowUpRight className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/security" />}
              className="h-9 gap-1.5 rounded-[7px] border-border bg-bg-elevated px-4 font-sans text-[13px] font-semibold text-text-primary hover:bg-bg-hover"
            >
              <span>Explore Security Architecture</span>
            </Button>
          </div>
        </section>

        <RelatedTrustPages current="about" />
      </article>
    </div>
  );
}
