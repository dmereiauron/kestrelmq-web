import Link from "next/link";
import { NPM_SDK_URL, PYPI_SDK_URL, PYTHON_SDK_SOURCE_URL, TS_SDK_SOURCE_URL } from "@/lib/site-url";

interface SdkCard {
  name: string;
  language: string;
  install: string;
  facts: string[];
  registry: {
    label: string;
    href: string;
  };
  source: string;
  docs: string;
}

const SDKS: SdkCard[] = [{
  name: "@kestrelmq/sdk",
  language: "TypeScript",
  install: "npm install @kestrelmq/sdk",

  facts: [
    "Zero dependencies, ESM, Node 22.12+",
    "events.send · deliveries · analytics",
    "verifyWebhookSignature",
  ],

  registry: {
    label: "npm",
    href: NPM_SDK_URL,
  },

  source: TS_SDK_SOURCE_URL,
  docs: "/docs/sdk/typescript-sdk",
}, {
  name: "kestrelmq",
  language: "Python",
  install: "pip install kestrelmq",

  facts: [
    "Python 3.10+, typed, httpx only",
    "Sync KestrelMQ · async AsyncKestrelMQ",
    "verify_webhook_signature",
  ],

  registry: {
    label: "PyPI",
    href: PYPI_SDK_URL,
  },

  source: PYTHON_SDK_SOURCE_URL,
  docs: "/docs/sdk/python-sdk",
}];

export function EcosystemSection() {
  return (
    <section
      id="sdks"
      aria-label="Official SDKs and self-hosting"
      className="border-b border-border bg-bg-card py-8">
      <div className="mx-auto grid max-w-[1440px] gap-5 px-5 sm:px-8 md:grid-cols-3 lg:px-12">
        {SDKS.map(sdk => <div key={sdk.name}>
          <h2 className="mb-2 text-sm font-medium">{sdk.language}SDK</h2>
          <code className="font-mono text-xs text-text-secondary">{sdk.install}</code>
          <div className="mt-3 flex gap-4 text-xs text-accent-primary">
            <Link href={sdk.docs}>Reference</Link>
            <a href={sdk.registry.href} target="_blank" rel="noopener noreferrer">{sdk.registry.label}↗</a>
          </div>
        </div>)}
        <div>
          <h2 className="mb-2 text-sm font-medium">Self-host with Docker</h2>
          <p className="text-xs leading-relaxed text-text-secondary">API :8080 · dashboard :3000 · PostgreSQL · Redis · workers</p>
          <Link
            href="/docs/getting-started/docker-quickstart"
            className="mt-3 inline-block text-xs text-accent-primary">Bootstrap instructions →</Link>
        </div>
      </div>
    </section>
  );
}
