import type { Metadata } from "next";
import { ArrowDownLeft, Webhook } from "lucide-react";
import { EcosystemSection } from "@/components/marketing/ecosystem-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { EventDeliveryFlow } from "@/components/marketing/event-delivery-flow";
import { LandingReveal } from "@/components/marketing/landing-reveal";
import { MarketingAction } from "@/components/marketing/marketing-action";
import { SectionHeading } from "@/components/marketing/section-heading";
import { LANDING_FAQS } from "@/lib/marketing-content";
import { ComparisonSection } from "@/components/marketing/comparison-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { McpSection } from "@/components/marketing/mcp-section";
import { PricingSection } from "@/components/marketing/pricing-section";
import { CLOUD_CTA, SELFHOST_DOCS_PATH, siteConfig } from "@kestrelmq/ui/config/site";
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

    mainEntity: LANDING_FAQS.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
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
      <LandingReveal>
        <EcosystemSection />
        <EventDeliveryFlow />
        <section id="connectors" aria-label="Connectors" className="scroll-mt-20 border-b border-border py-16 md:py-20">
          <div className="mx-auto max-w-[1440px] space-y-9 px-5 sm:px-8 lg:px-12">
            <SectionHeading eyebrow="Connectors" title="Events in. Notifications out." description="Send to your receivers, or buffer webhooks arriving from the services you already use." />
            <div className="grid gap-5 md:grid-cols-2">
              <article className="rounded-xl border border-border bg-bg-card p-6 sm:p-8">
                <Webhook aria-hidden="true" className="mb-5 size-5 text-accent-primary" />
                <h3 className="text-lg font-medium">Outbound delivery</h3>
                <p className="mt-3 max-w-lg text-sm leading-7 text-text-secondary">Signed webhooks, Mailgun email and Telegram messages. One worker pipeline for dispatch, retries and attempt history.</p>
                <p className="mt-5 font-mono text-[11px] text-text-muted">HTTP webhooks / Mailgun / Telegram</p>
                <MarketingAction href="/docs/concepts/integrations" className="mt-5">Connect a receiver</MarketingAction>
              </article>
              <article className="rounded-xl border border-border bg-bg-card p-6 sm:p-8">
                <ArrowDownLeft aria-hidden="true" className="mb-5 size-5 text-accent-primary" />
                <h3 className="text-lg font-medium">Inbound gateways</h3>
                <p className="mt-3 max-w-lg text-sm leading-7 text-text-secondary">Verify incoming webhooks and buffer accepted traffic while your application deploys. Resume forwarding at a controlled rate.</p>
                <p className="mt-5 font-mono text-[11px] text-text-muted">Stripe / Shopify / GitHub / Custom HMAC</p>
                <MarketingAction href="/docs/concepts/inbound-gateways" className="mt-5">Set up an inbound source</MarketingAction>
              </article>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-text-muted">
              <p>Need another channel? Add a provider to the worker.</p>
              <MarketingAction href="/docs/concepts/integrations#implementing-an-adapter">Adapter reference</MarketingAction>
            </div>
          </div>
        </section>
        <McpSection />
        <ComparisonSection />
        <PricingSection />
        <FaqSection />
        <section aria-label="Get started" className="border-b border-border py-16 md:py-24">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-7 px-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
            <SectionHeading eyebrow="Ready when you are" title="Focus on your product. We’ll handle delivery." description="Explore managed Cloud for routing, retries and delivery inspection. Keep the option to run the open-source engine yourself." />
            <div className="flex flex-wrap gap-3">
              <MarketingAction href={CLOUD_CTA.href} variant="primary">{CLOUD_CTA.label}</MarketingAction>
              <MarketingAction href={SELFHOST_DOCS_PATH} variant="secondary">Self-host with Docker</MarketingAction>
            </div>
          </div>
        </section>
      </LandingReveal>
    </div>
  );
}
