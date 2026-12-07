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
    "Why KestrelMQ exists — MIT-licensed open-core webhook and event infrastructure on NestJS, PostgreSQL, and BullMQ, built in public by @dmereiauron.",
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
    title: "No paywalled security or reliability features",
    body: "The NestJS gateway, BullMQ workers, PostgreSQL outbox sweeper, AES-256-GCM vault, DNS-pinned SSRF guard, inbound HMAC gateway, @kestrelmq/sdk, kestrelmq Python package, and MCP server are all MIT-licensed. Security and reliability features belong in the open repo, not behind a sales call.",
  },
  {
    icon: LockOpen,
    eyebrow: "PORTABILITY",
    title: "Switch between Cloud and Docker by changing one URL",
    body: "KestrelMQ Cloud and self-hosted Docker run the exact same /v1/* endpoints, Ajv JSON Schema validators, Handlebars templates, and X-KestrelMQ-Signature wire format on standard PostgreSQL and Redis. Moving either way is a KESTRELMQ_BASE_URL and API key swap — zero application rewrites.",
  },
] as const;

const ARCHITECTURE_LAYERS = [
  {
    step: "01",
    title: "Stateless HTTP Gateway",
    icon: Layers,
    detail:
      "Hashes kmq_live_ API keys with SHA-256, checks Redis sliding-window rate limits and MAX_QUEUE_WAITING_JOBS backpressure (503 + Retry-After), locks Idempotency-Key for 24 hours, runs Ajv validation (STRICT, WARN, or DISABLED), and writes the event plus PENDING deliveries in one PostgreSQL transaction before returning 202 Accepted.",
    badges: ["POST /v1/events", "Ajv JSON Schema", "202 Accepted"],
  },
  {
    step: "02",
    title: "Wildcard Fan-Out & Inbound Buffering",
    icon: GitBranch,
    detail:
      "Dot-prefix wildcards (order.*) and JsonLogic predicates fan one event out across HTTP webhooks, Mailgun email, and Telegram Bot targets. On ingress, Stripe, Shopify, GitHub, and custom HMAC gateways verify raw request bytes and let you pause forwarding during migrations, draining buffered events at max_rate_per_sec on resume.",
    badges: ["JsonLogic Rules", "Handlebars / BYOT", "HMAC Ingress"],
  },
  {
    step: "03",
    title: "BullMQ Workers, Outbox Sweeper & DLQ",
    icon: Server,
    detail:
      "Worker processes unseal AES-256-GCM credentials in memory, sign payloads with HMAC-SHA256 (emitting v1=<new>,v1=<old> during secret rotation), pin sockets to validated IPs with a 10s timeout, and retry 429/5xx across five total attempts with four default waits (10s → 1m → 5m → 30m, ±10% jitter); extended/replay budgets can reach the 2h tier. A 60s outbox sweeper re-enqueues any PENDING row older than 30s if Redis loses jobs.",
    badges: ["BullMQ Workers", "Outbox Sweeper", "deliveries-dlq"],
  },
  {
    step: "04",
    title: "Streamable HTTP MCP Server (/mcp)",
    icon: Bot,
    detail:
      "Mounted directly at /mcp behind the same workspace API key guard and rate limiter. Exposes 6 Zod-validated tools (send_event, list_deliveries, inspect_delivery, replay_delivery, get_analytics_summary, toggle_inbound_source) and 4 secret-redacted resources (kestrelmq://schemas, kestrelmq://templates, kestrelmq://routing-rules, kestrelmq://integrations) with triggeredBy: \"mcp\" audit attribution.",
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
            Webhook infrastructure built in public under MIT.
          </h1>
          <p className="font-sans text-[14.5px] leading-[1.65] text-text-secondary sm:text-[16px]">
            KestrelMQ is built in public by{" "}
            <a
              href="https://github.com/dmereiauron"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-[13.5px] text-accent-primary underline-offset-4 hover:underline"
            >
              @dmereiauron
            </a>
            . Your application posts one structured event to{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-[13px] text-text-primary">
              /v1/events
            </code>
            ; KestrelMQ commits it to a PostgreSQL transactional outbox,
            validates the payload, and fans deliveries out through BullMQ
            workers to signed HTTP webhooks, Mailgun, and Telegram.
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
              @dmereiauron · Zero Telemetry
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
        <section className="flex flex-col gap-3.5">
          <h2 className="font-sans text-[18px] font-semibold tracking-[-0.015em] text-text-primary sm:text-[21px]">
            Why KestrelMQ exists
          </h2>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            Every backend eventually hits the same fork in the road with
            webhooks. Hosted webhook gateways get you moving fast, then jump
            from a starter tier straight to $490+/mo or lock your routing
            logic, templates, and delivery history inside a proprietary black
            box. So most engineers wire up a weekend BullMQ worker and call it
            done.
          </p>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            That weekend worker handles the happy path, and then production
            exposes every edge case you skipped. Process crashes between the
            PostgreSQL commit and the Redis enqueue silently drop accepted
            events. Rotating a leaked{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              whsec_
            </code>{" "}
            secret breaks receivers mid-rollout unless you dual-sign{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              v1=&lt;new&gt;,v1=&lt;old&gt;
            </code>{" "}
            during a grace window. String-checking user-supplied URLs misses
            short-TTL DNS rebinding to{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              169.254.169.254
            </code>{" "}
            unless you validate every resolved record and pin the socket IP. One
            stalled customer endpoint starves the whole queue without
            per-integration{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              maxConcurrency
            </code>{" "}
            caps.
          </p>
          <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
            KestrelMQ was built so developers don&apos;t have to choose between
            enterprise SaaS pricing and rewriting those safeguards from scratch.
            The full engine is MIT-licensed open-core software maintained in
            public at{" "}
            <a
              href={siteConfig.coreRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-accent-primary underline-offset-4 hover:underline"
            >
              github.com/dmereiauron/kestrelmq
            </a>
            . Boot it on your own Docker host in five minutes with{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              ./scripts/selfhost-up.sh
            </code>
            , or run on KestrelMQ Cloud ($0 Free, $39/mo or $29/mo yearly on
            Pro) when you want managed backups, TLS, and upgrades.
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
              How the pieces fit together
            </h2>
            <p className="font-sans text-[14px] leading-[1.7] text-text-secondary sm:text-[14.5px]">
              Ingestion and outbound network I/O run in separate Node.js
              processes, and the same workspace API key model backs both REST
              calls and Model Context Protocol (MCP) sessions.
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
            Self-hosted instances include zero phone-home telemetry: you keep
            full custody of PostgreSQL, Redis, and your{" "}
            <code className="rounded-[4px] border border-border bg-bg-elevated px-1.5 py-0.5 font-mono text-xs text-text-primary">
              ENCRYPTION_MASTER_KEY
            </code>
            . KestrelMQ Cloud runs the exact same container images with managed
            backups, TLS, and sliding-window rate limits, and failed retry
            attempts never count toward your monthly delivery quota.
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
