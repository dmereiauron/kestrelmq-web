import Link from "next/link";
import { ArrowUpRight, BellRing, FlaskConical, Package, Server } from "lucide-react";

import {
  NPM_SDK_URL,
  PYPI_SDK_URL,
  PYTHON_SDK_SOURCE_URL,
  TS_SDK_SOURCE_URL,
} from "@/lib/site-url";

interface SdkCard {
  name: string;
  language: string;
  install: string;
  facts: string[];
  registry: { label: string; href: string };
  source: string;
  docs: string;
}

const SDKS: SdkCard[] = [
  {
    name: "@kestrelmq/sdk",
    language: "TypeScript",
    install: "npm install @kestrelmq/sdk",
    facts: [
      "Zero dependencies, ESM, Node 22.12+",
      "events.send · deliveries · analytics",
      "verifyWebhookSignature",
    ],
    registry: { label: "npm", href: NPM_SDK_URL },
    source: TS_SDK_SOURCE_URL,
    docs: "/docs/sdk/typescript-sdk",
  },
  {
    name: "kestrelmq",
    language: "Python",
    install: "pip install kestrelmq",
    facts: [
      "Python 3.10+, typed, httpx only",
      "Sync KestrelMQ · async AsyncKestrelMQ",
      "verify_webhook_signature",
    ],
    registry: { label: "PyPI", href: PYPI_SDK_URL },
    source: PYTHON_SDK_SOURCE_URL,
    docs: "/docs/sdk/python-sdk",
  },
];

const linkClass =
  "inline-flex items-center gap-1 font-mono text-[11.5px] text-text-secondary transition-colors hover:text-text-primary";

/** Official SDKs, the 5-minute self-hosted stack and workspace alerts. */
export function EcosystemSection() {
  return (
    <section
      id="sdks"
      className="scroll-mt-16 border-b border-border bg-bg-base py-12 md:py-16"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-7 px-5 sm:px-8 lg:px-12">
        <div className="flex max-w-[740px] flex-col gap-3">
          <span className="font-mono text-[11px] tracking-[0.08em] text-accent-primary uppercase sm:text-[11.5px]">
            SDKs &amp; SELF-HOSTING
          </span>
          <h2 className="font-sans text-[24px] leading-[1.2] font-bold tracking-[-0.025em] text-text-primary sm:text-[30px]">
            TypeScript and Python SDKs. Full Docker stack in five minutes.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {SDKS.map((sdk) => (
            <article
              key={sdk.name}
              className="flex flex-col gap-4 rounded-[10px] border border-border bg-bg-card p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Package className="size-4 text-accent-primary" />
                  <h3 className="font-mono text-[14px] font-semibold text-text-primary">
                    {sdk.name}
                  </h3>
                </div>
                <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10.5px] text-text-secondary">
                  {sdk.language}
                </span>
              </div>
              <code className="block overflow-x-auto rounded-[6px] border border-border bg-bg-base px-3 py-2 font-mono text-[12px] whitespace-nowrap text-text-primary">
                <span className="text-accent-primary">$</span> {sdk.install}
              </code>
              <ul className="flex flex-col gap-1.5 font-sans text-[13px] text-text-secondary">
                {sdk.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap items-center gap-4 pt-1">
                <a
                  href={sdk.registry.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  {sdk.registry.label} <ArrowUpRight className="size-3" />
                </a>
                <a
                  href={sdk.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  GitHub <ArrowUpRight className="size-3" />
                </a>
                <Link href={sdk.docs} className={linkClass}>
                  Docs
                </Link>
              </div>
            </article>
          ))}

          <article className="flex flex-col gap-4 rounded-[10px] border border-border bg-bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Server className="size-4 text-accent-primary" />
                <h3 className="font-sans text-[14px] font-semibold text-text-primary">
                  Self-hosted in 5 minutes
                </h3>
              </div>
              <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10.5px] text-text-secondary">
                Docker
              </span>
            </div>
            <code className="block overflow-x-auto rounded-[6px] border border-border bg-bg-base px-3 py-2 font-mono text-[12px] leading-[1.7] whitespace-pre text-text-primary">
              <span className="text-accent-primary">$</span> git clone
              https://github.com/dmereiauron/kestrelmq.git{"\n"}
              <span className="text-accent-primary">$</span> cd kestrelmq &amp;&amp;
              ./scripts/selfhost-up.sh
            </code>
            <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
              Generates <code className="font-mono text-[12px]">.env.selfhost</code>{" "}
              secrets and starts{" "}
              <code className="font-mono text-[12px]">docker-compose.selfhost.yml</code>
              : PostgreSQL, Redis, API (:8080), worker and dashboard (:3000).
            </p>
            <p className="flex items-start gap-2 font-sans text-[13px] leading-[1.6] text-text-secondary">
              <BellRing className="mt-0.5 size-3.5 shrink-0 text-accent-primary" />
              <span>
                Workspace System Alerts post dead-letter and quota alerts to
                Slack, Discord, Telegram or any signed webhook.
              </span>
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/docs/getting-started/docker-quickstart"
                className={linkClass}
              >
                Self-hosting guide
              </Link>
              <Link href="/docs/concepts/system-alerts" className={linkClass}>
                System alerts
              </Link>
            </div>
          </article>
        </div>

        <article className="flex flex-col gap-3 rounded-[10px] border border-border bg-bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="size-4 text-accent-primary" />
              <h3 className="font-sans text-[14px] font-semibold text-text-primary">
                Built-in Echo Sandbox &amp; Signature Verifier
              </h3>
            </div>
            <span className="rounded-[5px] border border-border bg-bg-elevated px-2 py-0.5 font-mono text-[10.5px] text-text-secondary">
              Zero external tunnels
            </span>
          </div>
          <p className="font-sans text-[13px] leading-[1.6] text-text-secondary">
            Point any route at{" "}
            <code className="font-mono text-[12px]">
              /v1/sandbox/sink/:workspaceId
            </code>{" "}
            to force <code className="font-mono text-[12px]">200</code>,{" "}
            <code className="font-mono text-[12px]">500</code>,{" "}
            <code className="font-mono text-[12px]">429</code>, or 12-second{" "}
            <code className="font-mono text-[12px]">timeout</code> responses
            without <code className="font-mono text-[12px]">webhook.site</code>{" "}
            or local tunnels. Each call checks the{" "}
            <code className="font-mono text-[12px]">HMAC-SHA256</code> header
            and returns <code className="font-mono text-[12px]">signatureValid</code>,
            while the Delivery Inspector generates Node.js, Python, and Go
            verifiers from the recorded attempt. Coding agents can also read
            your routing graph via secret-redacted MCP resources (
            <code className="font-mono text-[12px]">kestrelmq://routing-rules</code>
            ,{" "}
            <code className="font-mono text-[12px]">kestrelmq://integrations</code>
            ).
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/docs/concepts/testing-webhooks" className={linkClass}>
              Echo Sandbox guide
            </Link>
            <Link
              href="/blog/test-webhook-retries-hmac-without-tunnels"
              className={linkClass}
            >
              10-second retry walkthrough
            </Link>
            <Link href="/docs/mcp/mcp-server" className={linkClass}>
              MCP topology resources
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
