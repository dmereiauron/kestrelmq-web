import type { Metadata } from "next";
import Link from "next/link";
import { EcosystemSection } from "@/components/marketing/ecosystem-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { EventDeliveryFlow } from "@/components/marketing/event-delivery-flow";
import { RetrySandbox } from "@/components/marketing/retry-sandbox";
import { ComparisonSection } from "@/components/marketing/comparison-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { McpSection } from "@/components/marketing/mcp-section";
import { PricingSection } from "@/components/marketing/pricing-section";
import { siteConfig } from "@kestrelmq/ui/config/site";
import { NPM_SDK_URL, PUBLIC_SITE_URL, PYPI_SDK_URL, PYTHON_SDK_SOURCE_URL, TS_SDK_SOURCE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const LANDING_JSON_LD = {
  "@context": "https://schema.org",

  "@graph": [{
    "@type": "SoftwareApplication",
    "@id": `${PUBLIC_SITE_URL}/#software`,
    name: siteConfig.name,
    url: PUBLIC_SITE_URL,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Linux, macOS, Windows (Docker)",
    license: "https://opensource.org/licenses/MIT",
    description: "Open-source webhook and event delivery infrastructure with at-least-once delivery, HMAC-signed webhooks with interactive Node.js/Python/Go signature verification, a built-in Echo Sandbox (/v1/sandbox/sink/:workspaceId), a native MCP server with secret-redacted topology resources and triggeredBy audit attribution, per-integration concurrency limits, Workspace System Alerts, and official TypeScript and Python SDKs.",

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
  }, {
    "@type": "SoftwareSourceCode",
    "@id": `${PUBLIC_SITE_URL}/#sdk-typescript`,
    name: "@kestrelmq/sdk",
    description: "Official zero-dependency TypeScript SDK for KestrelMQ. Install with npm install @kestrelmq/sdk.",
    programmingLanguage: "TypeScript",
    codeRepository: TS_SDK_SOURCE_URL,
    url: NPM_SDK_URL,
    license: "https://opensource.org/licenses/MIT",

    isPartOf: {
      "@id": `${PUBLIC_SITE_URL}/#software`,
    },
  }, {
    "@type": "SoftwareSourceCode",
    "@id": `${PUBLIC_SITE_URL}/#sdk-python`,
    name: "kestrelmq",
    description: "Official Python SDK for KestrelMQ with sync KestrelMQ and async AsyncKestrelMQ clients and webhook signature verification. Install with pip install kestrelmq.",
    programmingLanguage: "Python",
    runtimePlatform: "Python 3.10+",
    codeRepository: PYTHON_SDK_SOURCE_URL,
    url: PYPI_SDK_URL,
    license: "https://opensource.org/licenses/MIT",

    isPartOf: {
      "@id": `${PUBLIC_SITE_URL}/#software`,
    },
  }, {
    "@type": "FAQPage",
    "@id": `${PUBLIC_SITE_URL}/#faq`,

    mainEntity: [{
      "@type": "Question",
      name: "Do failed retries count against my monthly quota?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "No. Only successfully completed deliveries count toward your monthly allowance (10,000 on Free, 500,000 on Pro). Retries, 429/5xx responses and deliveries that end in the dead-letter queue are never billed.",
      },
    }, {
      "@type": "Question",
      name: "What does at-least-once delivery mean, and how does Idempotency-Key fit in?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "Accepted events are persisted in the transactional outbox; matched routes receive at-least-once retry delivery, while failed attempts remain inspectable and replayable. Receivers should remain idempotent. An event with no matching routes creates no deliveries. Send an Idempotency-Key on ingest so a repeated key within 24 hours returns the original event, and on the receiving side verify X-KestrelMQ-Signature and deduplicate on X-KestrelMQ-Delivery-Id.",
      },
    }, {
      "@type": "Question",
      name: "Can I move from Cloud to Self-Hosted later (or the other way)?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "Application event emission uses the same API contract after updating the SDK base URL and API key. Routes, integrations, secrets, templates, and history need a separate migration. Self-hosting is MIT licensed with no quotas or license fees via ./scripts/selfhost-up.sh.",
      },
    }, {
      "@type": "Question",
      name: "Which languages have official SDKs?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "TypeScript (npm install @kestrelmq/sdk) and Python (pip install kestrelmq, Python 3.10+, sync and async clients). Both send events and verify webhook signatures, including during secret rotation, and the Delivery Inspector generates ready-to-run Node.js, Python, and Go HMAC verification snippets for any attempt.",
      },
    }, {
      "@type": "Question",
      name: "How can I test retries, DLQ and HMAC signatures without ngrok or webhook.site?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "Use KestrelMQ's built-in Echo Sandbox at /v1/sandbox/sink/:workspaceId (with /200, /500, /429, or /timeout modes). It records incoming requests inside your workspace, returns diagnostic JSON (receivedAt, method, headers, body, signatureValid), and lets you verify retries and deliveries-dlq with zero external tunnels.",
      },
    }, {
      "@type": "Question",
      name: "How do Claude Code and Cursor inspect my routing topology via MCP without exposing secrets?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "Point your editor at /mcp with a workspace kmq_live_ API key. Alongside 6 strict Zod-validated tools, KestrelMQ exposes 4 read-only resources: kestrelmq://schemas, kestrelmq://templates, kestrelmq://routing-rules (URLs reduced to their origin), and kestrelmq://integrations (channel, provider, maxConcurrency, and pause state — credentials and signing secrets are never included). Every event and replay also records triggeredBy (api, dashboard, or mcp).",
      },
    }, {
      "@type": "Question",
      name: "How do billing, cancellation and refunds work?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "Pro is $39 / month, or $29 / month billed yearly, processed via Polar. Cancel any time and keep Pro until the end of the paid period, with a 14-day full refund policy for new Pro subscriptions.",
      },
    }, {
      "@type": "Question",
      name: "What happens if I go over my plan?",

      acceptedAnswer: {
        "@type": "Answer",
        text: "Free workspaces are capped at 10,000 deliveries / month. Pro includes 500,000 and adds $8 per extra 100k. Requests above the configured rate limit receive 429 with a Retry-After header.",
      },
    }],
  }],
};

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(LANDING_JSON_LD).replace(/</g, "\\u003c"),
        }} />
      <HeroSection />
      <EcosystemSection />
      <EventDeliveryFlow />
      <RetrySandbox />
      <McpSection />
      <section
        id="connectors"
        aria-labelledby="connectors-title"
        className="scroll-mt-20 border-b border-border py-14 md:py-20">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-7 px-5 sm:px-8 lg:px-12">
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-wider text-accent-primary">Connectors</p>
            <h2 id="connectors-title" className="text-3xl font-semibold tracking-tight">One delivery engine. Clear channel boundaries.</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-xl border border-border bg-bg-card p-6">
              <h3 className="mb-3 font-semibold">Outbound delivery</h3>
              <p className="text-sm leading-relaxed text-text-secondary">Signed HTTP webhooks, Mailgun email, and Telegram Bot messages share worker dispatch, configurable concurrency, retries and attempt inspection.</p>
              <Link
                className="mt-4 inline-block text-sm text-accent-primary underline"
                href="/docs/concepts/integrations">Configure integrations</Link>
            </article>
            <article className="rounded-xl border border-border bg-bg-card p-6">
              <h3 className="mb-3 font-semibold">Inbound gateways</h3>
              <p className="text-sm leading-relaxed text-text-secondary">Verify Stripe, Shopify, GitHub or custom HMAC requests, buffer accepted traffic during deploys, and resume at a controlled forwarding rate.</p>
              <Link
                className="mt-4 inline-block text-sm text-accent-primary underline"
                href="/docs/concepts/inbound-gateways">Configure inbound sources</Link>
            </article>
          </div>
          <details className="rounded-xl border border-border bg-bg-card p-5">
            <summary
              className="cursor-pointer font-medium outline-none focus-visible:ring-2 focus-visible:ring-accent-primary">Build a custom adapter</summary>
            <p className="my-3 text-sm text-text-secondary">Extend Core&apos;s NotificationProvider and register it with ProviderFactory. Worker execution provides retries and audit handling; outbound targets must retain DNS-pinned SSRF checks.</p>
            <pre
              className="overflow-x-auto rounded-lg bg-bg-base p-4 text-xs leading-relaxed text-text-secondary"><code>{`abstract class NotificationProvider {
  abstract readonly provider: IntegrationProvider;
  abstract readonly channel: IntegrationChannel;
  abstract send(request: ProviderSendRequest): Promise<ProviderSendResult>;
  abstract testConnection(
    credentials: ProviderCredentials,
    context: ProviderTestContext,
  ): Promise<ProviderSendResult>;
}`}</code></pre>
            <Link
              href="/docs/concepts/integrations#implementing-an-adapter"
              className="mt-3 inline-block text-sm text-accent-primary underline">Adapter contract</Link>
          </details>
        </div>
      </section>
      <ComparisonSection />
      <PricingSection />
      <FaqSection />
    </div>
  );
}
