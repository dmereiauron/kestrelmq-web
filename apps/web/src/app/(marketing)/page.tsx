import Link from "next/link";
import {
  ArrowUpRight,
  Check,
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
import { DASHBOARD_URL } from "@kestrelmq/ui/config/site";
import { HeroSection } from "@/components/marketing/hero-section";
import { McpSection } from "@/components/marketing/mcp-section";

const PIPELINE_STEPS = [
  {
    step: "1",
    title: "Ingest (<10ms)",
    icon: Zap,
    body: "API key auth, Ajv JSON Schema check, Idempotency-Key lock, and transactional PostgreSQL insert — responds 202 Accepted without blocking.",
    tags: [
      { label: "202 Accepted", dot: "bg-dot-ok" },
      { label: "Idempotency-Key" },
    ],
  },
  {
    step: "2",
    title: "Route & Render",
    icon: GitBranch,
    body: "Wildcard and JsonLogic rules fan out to matched integrations; Handlebars templates render channel bodies or pass BYOT payload.html.",
    tags: [{ label: "order.*" }, { label: "JsonLogic · Handlebars" }],
  },
  {
    step: "3",
    title: "Sign & Deliver",
    icon: Send,
    body: "Isolated BullMQ worker decrypts AES-256-GCM credentials in memory, computes HMAC-SHA256 signature, and dispatches with a strict 10s timeout.",
    tags: [{ label: "X-KestrelMQ-Signature" }, { label: "10s timeout" }],
  },
  {
    step: "4",
    title: "Audit & DLQ",
    icon: History,
    body: "Every attempt is recorded in delivery_attempts with [REDACTED] secrets; transient 429/5xx retry with jitter before landing in deliveries-dlq.",
    tags: [
      { label: "delivery_attempts" },
      { label: "DLQ Replay", dot: "bg-dot-err" },
    ],
  },
] as const;

const PRICING_TIERS = [
  {
    name: "Community / Self-Hosted",
    plan: "FREE" as const,
    deploymentBadge: "Self-Hosted · MIT",
    price: "$0",
    period: "forever · Self-Hosted",
    description:
      "MIT licensed — run KestrelMQ on your own Docker or Kubernetes stack with unlimited workers.",
    features: [
      "Unlimited BullMQ workers on your own infra",
      "60 req / 60s default rate limit (.env override)",
      "7-day delivery_attempts audit retention",
      "Full MCP server & @kestrelmq/sdk",
      "Community support on GitHub",
    ],
    ctaLabel: "Deploy with Docker",
    ctaHref: "/docs",
    external: false,
    highlighted: false,
  },
  {
    name: "Pro",
    plan: "PRO" as const,
    deploymentBadge: "Early Access · Cloud & Self-Hosted",
    price: "$29",
    period: "/ month · Early Access",
    description:
      "Managed control plane or self-hosted license with higher quotas, 30-day audit history, and DLQ alerting.",
    features: [
      "600 req / 60s workspace rate limit",
      "30-day delivery_attempts audit retention",
      "Priority DLQ alerts & incident webhooks",
      "Multi-workspace RBAC & key rotation",
      "Email support, 1 business day",
    ],
    ctaLabel: "Join Early Access",
    ctaHref: `${DASHBOARD_URL}/register`,
    external: true,
    highlighted: true,
  },
  {
    name: "Enterprise",
    plan: "ENTERPRISE" as const,
    deploymentBadge: "Early Access · Self-Hosted / VPC",
    price: "Custom",
    period: "Dedicated or Self-Hosted",
    description:
      "For regulated engineering teams running KestrelMQ as shared internal event infrastructure.",
    features: [
      "3,000+ req / 60s sustained rate limit",
      "90-day delivery_attempts audit retention",
      "Custom HMAC schemes, SAML SSO & KMS",
      "Dedicated SLA & architecture onboarding",
      "Private deployment & security review",
    ],
    ctaLabel: "Contact Sales",
    ctaHref: `${DASHBOARD_URL}/register`,
    external: true,
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* 1. Hero Section */}
      <HeroSection />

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
              Built like infrastructure, not a connector you can&apos;t swap.
            </h2>
            <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
              Four operational guarantees that carry every event from your
              backend to any destination — and every third-party webhook safely
              back in, whichever provider signed it.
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
                  Strict API vs. worker separation: the stateless HTTP gateway
                  validates, persists, and enqueues in under 10ms without ever
                  making an outbound network call. Isolated BullMQ workers
                  execute adapters, retry transient 429/5xx with jittered
                  backoff, and route exhausted jobs to{" "}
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
                  Versioned JSON Schema contracts compiled with Ajv and cached
                  in Redis. Reject malformed payloads before queue ingress in{" "}
                  <code className="font-mono text-xs text-text-primary">
                    STRICT
                  </code>{" "}
                  mode with RFC 9457{" "}
                  <code className="font-mono text-xs text-text-primary">
                    application/problem+json
                  </code>
                  , or log drift safely in{" "}
                  <code className="font-mono text-xs text-text-primary">
                    WARN
                  </code>{" "}
                  mode during migrations.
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
                  <span>errors.kestrelmq.io/bad-request</span>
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
                  Verify upstream webhook signatures over raw request bytes —
                  Stripe, Shopify, GitHub, or custom HMAC — then pause forward
                  delivery during deploys and drain buffered events smoothly at{" "}
                  <code className="font-mono text-xs text-text-primary">
                    max_rate_per_sec
                  </code>
                  .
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
                  Adapter tokens, SMTP credentials, and signing secrets are
                  sealed at rest with{" "}
                  <code className="font-mono text-xs text-text-primary">
                    AES-256-GCM
                  </code>
                  . Workspace API keys store only{" "}
                  <code className="font-mono text-xs text-text-primary">
                    SHA-256
                  </code>{" "}
                  digests, passwords use{" "}
                  <code className="font-mono text-xs text-text-primary">
                    Argon2id
                  </code>
                  , and recursive redaction masks sensitive fields before any
                  audit row touches disk.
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
              From one POST to a signed, audited delivery.
            </h2>
            <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
              Every event walks the same four stages. Each stage is observable,
              replayable, and isolated from the one before it.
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
                EXTENSIBLE CONNECTOR ECOSYSTEM
              </span>
              <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
                Connector-agnostic by design.
              </h2>
              <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
                Channels are drivers behind one interface. Ship with built-in
                outbound and inbound providers, swap credentials without
                touching product code, or register your own adapter.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-[6px] border border-border bg-bg-elevated px-3 py-2">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-dot-ok"
              />
              <span className="font-mono text-[11px] text-text-secondary">
                Growing registry • Modular driver architecture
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

      {/* 6. Open Source & Plans */}
      <section
        id="pricing"
        className="scroll-mt-16 bg-bg-base py-14 md:py-20 lg:py-22"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 sm:px-8 lg:gap-10 lg:px-12">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="flex max-w-[740px] flex-col gap-3.5">
              <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
                OPEN SOURCE &amp; PLANS
              </span>
              <h2 className="font-sans text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[32px] lg:text-[36px]">
                Self-host it free, forever. Pay only for managed convenience.
              </h2>
              <p className="font-sans text-[14px] leading-[1.65] text-text-secondary sm:text-[15.5px]">
                Plans map 1:1 to the{" "}
                <code className="font-mono text-xs text-text-primary">
                  workspaces.plan
                </code>{" "}
                enum — the same rate limits and retention windows you can
                override in{" "}
                <code className="font-mono text-xs text-text-primary">
                  .env
                </code>{" "}
                when self-hosting.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-[6px] border border-state-warn-border bg-state-warn-bg px-3 py-1.5 font-mono text-[11px] text-accent-primary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-accent-primary"
              />
              <span>Self-Hosted Ready · Cloud Early Access</span>
            </div>
          </div>

          {/* 3 Plan Cards */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.plan}
                className={
                  tier.highlighted
                    ? "flex flex-col justify-between gap-6 rounded-[10px] border border-accent-primary/45 bg-bg-card p-6 ring-1 ring-accent-primary/15 sm:p-7"
                    : "flex flex-col justify-between gap-6 rounded-[10px] border border-border bg-bg-card p-6 sm:p-7"
                }
              >
                <div className="flex flex-col gap-5">
                  {/* Card Top */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-sans text-[17px] font-semibold text-text-primary">
                        {tier.name}
                      </h3>
                      <StatusBadge status={tier.plan} size="sm" />
                    </div>
                    <span className="font-mono text-[11px] text-text-muted">
                      {tier.deploymentBadge}
                    </span>
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-sans text-[34px] leading-none font-bold tracking-[-0.03em] text-text-primary sm:text-[38px]">
                      {tier.price}
                    </span>
                    <span className="font-sans text-xs text-text-muted">
                      {tier.period}
                    </span>
                  </div>

                  <p className="font-sans text-[13.5px] leading-[1.6] text-text-secondary">
                    {tier.description}
                  </p>

                  <div className="h-px w-full bg-border" />

                  {/* Feature List */}
                  <ul className="flex flex-col gap-2.5">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className={
                            tier.highlighted
                              ? "mt-0.5 size-3.5 shrink-0 text-accent-primary"
                              : "mt-0.5 size-3.5 shrink-0 text-text-muted"
                          }
                        />
                        <span className="font-sans text-[13px] leading-[1.5] text-text-secondary">
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tier Action */}
                <Button
                  variant={tier.highlighted ? "default" : "outline"}
                  nativeButton={false}
                  render={
                    tier.external ? (
                      <a href={tier.ctaHref} />
                    ) : (
                      <Link href={tier.ctaHref} />
                    )
                  }
                  className={
                    tier.highlighted
                      ? "h-11 w-full justify-center rounded-[8px] bg-accent-primary font-sans text-[13.5px] font-semibold text-[#09090B] hover:bg-accent-primary-hover"
                      : "h-11 w-full justify-center rounded-[8px] border-border bg-bg-elevated font-sans text-[13.5px] font-semibold text-text-primary hover:bg-bg-hover"
                  }
                >
                  {tier.ctaLabel}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
