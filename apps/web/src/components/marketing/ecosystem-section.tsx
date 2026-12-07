import { Code2, Terminal } from "lucide-react";
import { MarketingAction } from "./marketing-action";

export function EcosystemSection() {
  return (
    <section id="sdks" aria-label="SDKs and self-hosting" className="border-b border-border bg-bg-card/60 py-8 md:py-10">
      <div className="mx-auto grid max-w-[1440px] gap-7 px-5 sm:px-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border lg:px-12">
        <div className="md:pr-7">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Code2 aria-hidden="true" className="size-4 text-text-muted" />TypeScript</div>
          <code className="font-mono text-xs text-text-secondary">npm install @kestrelmq/sdk</code>
          <MarketingAction href="/docs/sdk/typescript-sdk" className="mt-3 flex text-xs">SDK reference</MarketingAction>
        </div>
        <div className="md:px-7">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Code2 aria-hidden="true" className="size-4 text-text-muted" />Python</div>
          <code className="font-mono text-xs text-text-secondary">pip install kestrelmq</code>
          <MarketingAction href="/docs/sdk/python-sdk" className="mt-3 flex text-xs">Sync and async clients</MarketingAction>
        </div>
        <div className="md:pl-7">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Terminal aria-hidden="true" className="size-4 text-text-muted" />Cloud or your infrastructure</div>
          <p className="text-xs leading-6 text-text-secondary">One open-source engine. Choose who runs it.</p>
          <MarketingAction href="/docs/getting-started/docker-quickstart" className="mt-3 flex text-xs">Self-hosting option</MarketingAction>
        </div>
      </div>
    </section>
  );
}
